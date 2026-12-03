import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { COSMETICS_CATALOG, SKILL_EFFECTS_CATALOG, SoulsProfile } from './game/cosmetics';
import { CosmeticId, DifficultyKey, GameMode, HeroClassId, SkillEffectId, WeaponClassId } from './game/types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId
);

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!isFirebaseConfigured) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface CloudAccountProfile {
  uid: string;
  displayName: string;
  souls: number;
  unlockedCosmetics: CosmeticId[];
  equippedCosmetic: CosmeticId | null;
  unlockedSkillEffects: SkillEffectId[];
  equippedSkillEffect: SkillEffectId | null;
  totalRuns: number;
  totalChestsOpened: number;
  bestScore: number;
  highestFloor: number;
  preferredHeroClass: HeroClassId;
  preferredWeaponId: WeaponClassId;
}

const USERS_COLLECTION = 'users';
const CLOUD_UID_STORAGE_KEY = 'dungeon_bouncer_cloud_uid_v1';

const VALID_COSMETICS = new Set<string>(COSMETICS_CATALOG.map((c) => c.id));
const VALID_SKILL_EFFECTS = new Set<string>(SKILL_EFFECTS_CATALOG.map((e) => e.id));
const VALID_HERO_CLASSES = new Set<HeroClassId>(['ronin', 'phantom', 'vanguard', 'volt']);
const VALID_WEAPONS = new Set<WeaponClassId>([
  'holy_staff',
  'tank_shield',
  'assassin_blades',
  'warrior_greatsword',
  'ranger_bow',
]);

function clampInt(val: unknown, min: number, max: number): number {
  const n = Math.floor(Number(val) || 0);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeDisplayName(raw: unknown, fallback = 'Slayer'): string {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  const base = cleaned || fallback;
  return base.slice(0, 32);
}

function sanitizeCosmeticList(raw: unknown): CosmeticId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<CosmeticId>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_COSMETICS.has(item)) {
      seen.add(item as CosmeticId);
      if (seen.size >= 32) break;
    }
  }
  return Array.from(seen);
}

function sanitizeSkillEffectList(raw: unknown): SkillEffectId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<SkillEffectId>();
  for (const item of raw) {
    const normalized = item === 'zodiac_celestial' ? 'zodiac_leo' : item;
    if (typeof normalized === 'string' && VALID_SKILL_EFFECTS.has(normalized)) {
      seen.add(normalized as SkillEffectId);
      if (seen.size >= 64) break;
    }
  }
  return Array.from(seen);
}

function sanitizeHeroClass(raw: unknown): HeroClassId {
  if (typeof raw === 'string' && VALID_HERO_CLASSES.has(raw as HeroClassId)) {
    return raw as HeroClassId;
  }
  return 'ronin';
}

function sanitizeWeaponId(raw: unknown): WeaponClassId {
  if (typeof raw === 'string' && VALID_WEAPONS.has(raw as WeaponClassId)) {
    return raw as WeaponClassId;
  }
  return 'warrior_greatsword';
}

export function sanitizeCloudAccountProfile(
  uid: string,
  raw: Partial<CloudAccountProfile>
): CloudAccountProfile {
  const unlockedCosmetics = sanitizeCosmeticList(raw.unlockedCosmetics);
  const unlockedSkillEffects = sanitizeSkillEffectList(raw.unlockedSkillEffects);
  const equippedCosmetic =
    raw.equippedCosmetic && unlockedCosmetics.includes(raw.equippedCosmetic)
      ? raw.equippedCosmetic
      : null;
  const rawEquippedFx =
    (raw.equippedSkillEffect as string | null | undefined) === 'zodiac_celestial'
      ? ('zodiac_leo' as SkillEffectId)
      : raw.equippedSkillEffect;
  const equippedSkillEffect =
    rawEquippedFx && unlockedSkillEffects.includes(rawEquippedFx)
      ? rawEquippedFx
      : null;

  return {
    uid,
    displayName: sanitizeDisplayName(raw.displayName, 'Slayer'),
    souls: clampInt(raw.souls, 0, 100000000),
    unlockedCosmetics,
    equippedCosmetic,
    unlockedSkillEffects,
    equippedSkillEffect,
    totalRuns: clampInt(raw.totalRuns, 0, 1000000),
    totalChestsOpened: clampInt(raw.totalChestsOpened, 0, 1000000),
    bestScore: clampInt(raw.bestScore, 0, 1000000000),
    highestFloor: clampInt(raw.highestFloor, 0, 1000),
    preferredHeroClass: sanitizeHeroClass(raw.preferredHeroClass),
    preferredWeaponId: sanitizeWeaponId(raw.preferredWeaponId),
  };
}

export function getLastSyncedUid(): string | null {
  try {
    return localStorage.getItem(CLOUD_UID_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setLastSyncedUid(uid: string | null) {
  try {
    if (uid) localStorage.setItem(CLOUD_UID_STORAGE_KEY, uid);
    else localStorage.removeItem(CLOUD_UID_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

const INGAME_EMAIL_DOMAIN = 'accounts.dungeonbouncer.app';

export function resolveInGameAuthCredentials(identifier: string): {
  email: string;
  displayName: string;
} {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('Enter a username or email.');
  }
  if (trimmed.includes('@')) {
    const normalizedEmail = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('Enter a valid email address or plain username.');
    }
    const prefix = normalizedEmail.split('@')[0] || 'Slayer';
    return {
      email: normalizedEmail,
      displayName: sanitizeDisplayName(prefix, 'Slayer'),
    };
  }

  const normalizedUser = trimmed.toLowerCase();
  if (!/^[a-z0-9._-]{3,24}$/.test(normalizedUser)) {
    throw new Error('Username must be 3–24 characters using letters, numbers, ".", "_", or "-".');
  }
  return {
    email: `${normalizedUser}@${INGAME_EMAIL_DOMAIN}`,
    displayName: sanitizeDisplayName(trimmed, 'Slayer'),
  };
}

export function formatInGameAuthError(err: unknown): {
  message: string;
  needsProviderEnable: boolean;
} {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return {
      message: 'In-game accounts (Email/Password) must be enabled in Firebase Console first.',
      needsProviderEnable: true,
    };
  }
  if (code === 'auth/email-already-in-use') {
    return {
      message: 'That username / account is already taken. Try logging in instead.',
      needsProviderEnable: false,
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      message: 'Incorrect username or password.',
      needsProviderEnable: false,
    };
  }
  if (code === 'auth/weak-password') {
    return {
      message: 'Password must be at least 6 characters.',
      needsProviderEnable: false,
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      message: 'Enter a valid username (3–24 letters/numbers) or email.',
      needsProviderEnable: false,
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      message: 'Too many attempts. Please wait a moment and try again.',
      needsProviderEnable: false,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Network error. Check your Wi-Fi or internet connection.',
      needsProviderEnable: false,
    };
  }
  if (err instanceof Error && err.message && !err.message.startsWith('Firebase:')) {
    return {
      message: err.message,
      needsProviderEnable: false,
    };
  }
  return {
    message: 'Account sign-in failed. Please try again.',
    needsProviderEnable: false,
  };
}

export async function registerInGameAccount(
  identifier: string,
  password: string
): Promise<User> {
  if (!isFirebaseConfigured) {
    throw new Error('Cloud accounts are not configured.');
  }
  const { email, displayName } = resolveInGameAuthCredentials(identifier);
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  try {
    await updateProfile(cred.user, { displayName });
  } catch {
    // non-fatal; Firestore profile stores sanitized displayName
  }
  return cred.user;
}

export async function loginInGameAccount(
  identifier: string,
  password: string
): Promise<User> {
  if (!isFirebaseConfigured) {
    throw new Error('Cloud accounts are not configured.');
  }
  const { email } = resolveInGameAuthCredentials(identifier);
  if (!password) {
    throw new Error('Enter your password.');
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  setLastSyncedUid(null);
  if (!isFirebaseConfigured) return;
  await signOut(auth);
}

function sameStringArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

export async function loadOrMergeCloudAccount(
  user: User,
  localState: {
    soulsProfile: SoulsProfile;
    displayName: string;
    preferredHeroClass: HeroClassId;
    preferredWeaponId: WeaponClassId;
    bestScore?: number;
    highestFloor?: number;
  }
): Promise<CloudAccountProfile> {
  const path = `${USERS_COLLECTION}/${user.uid}`;
  const docRef = doc(db, USERS_COLLECTION, user.uid);
  const lastUid = getLastSyncedUid();
  const canMergeGuestProgress = !lastUid;
  const isSameAccountRefresh = lastUid === user.uid;

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const emailHandle =
    user.email && user.email.includes('@') ? user.email.split('@')[0] : '';
  const fallbackName = sanitizeDisplayName(
    localState.displayName && localState.displayName !== 'Player' && localState.displayName !== 'Player 1'
      ? localState.displayName
      : user.displayName || emailHandle || localState.displayName || 'Slayer',
    'Slayer'
  );

  if (!snap.exists()) {
    const initialProfile = sanitizeCloudAccountProfile(user.uid, {
      uid: user.uid,
      displayName: fallbackName,
      souls: canMergeGuestProgress ? localState.soulsProfile.souls : 0,
      unlockedCosmetics: canMergeGuestProgress ? localState.soulsProfile.unlockedCosmetics : [],
      equippedCosmetic: canMergeGuestProgress ? localState.soulsProfile.equippedCosmetic : null,
      unlockedSkillEffects: canMergeGuestProgress ? localState.soulsProfile.unlockedSkillEffects : [],
      equippedSkillEffect: canMergeGuestProgress ? localState.soulsProfile.equippedSkillEffect : null,
      totalRuns: canMergeGuestProgress ? localState.soulsProfile.totalRuns : 0,
      totalChestsOpened: canMergeGuestProgress ? localState.soulsProfile.totalChestsOpened : 0,
      bestScore: canMergeGuestProgress ? localState.bestScore || 0 : 0,
      highestFloor: canMergeGuestProgress ? localState.highestFloor || 0 : 0,
      preferredHeroClass: localState.preferredHeroClass,
      preferredWeaponId: localState.preferredWeaponId,
    });

    try {
      await setDoc(docRef, {
        ...initialProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    setLastSyncedUid(user.uid);
    return initialProfile;
  }

  const cloud = sanitizeCloudAccountProfile(
    user.uid,
    snap.data() as Partial<CloudAccountProfile>
  );

  if (!canMergeGuestProgress && !isSameAccountRefresh) {
    setLastSyncedUid(user.uid);
    return cloud;
  }

  const guest = localState.soulsProfile;
  const hasGuestProgress =
    guest.souls > 0 ||
    guest.unlockedCosmetics.length > 0 ||
    guest.unlockedSkillEffects.length > 0 ||
    guest.totalRuns > 0 ||
    guest.totalChestsOpened > 0;

  if (canMergeGuestProgress && hasGuestProgress) {
    const merged = sanitizeCloudAccountProfile(user.uid, {
      ...cloud,
      souls: cloud.souls + guest.souls,
      unlockedCosmetics: [...cloud.unlockedCosmetics, ...guest.unlockedCosmetics],
      equippedCosmetic: cloud.equippedCosmetic || guest.equippedCosmetic,
      unlockedSkillEffects: [...cloud.unlockedSkillEffects, ...guest.unlockedSkillEffects],
      equippedSkillEffect: cloud.equippedSkillEffect || guest.equippedSkillEffect,
      totalRuns: cloud.totalRuns + guest.totalRuns,
      totalChestsOpened: cloud.totalChestsOpened + guest.totalChestsOpened,
      bestScore: Math.max(cloud.bestScore, localState.bestScore || 0),
      highestFloor: Math.max(cloud.highestFloor, localState.highestFloor || 0),
    });

    try {
      await updateDoc(docRef, {
        displayName: merged.displayName,
        souls: merged.souls,
        unlockedCosmetics: merged.unlockedCosmetics,
        equippedCosmetic: merged.equippedCosmetic,
        unlockedSkillEffects: merged.unlockedSkillEffects,
        equippedSkillEffect: merged.equippedSkillEffect,
        totalRuns: merged.totalRuns,
        totalChestsOpened: merged.totalChestsOpened,
        bestScore: merged.bestScore,
        highestFloor: merged.highestFloor,
        preferredHeroClass: merged.preferredHeroClass,
        preferredWeaponId: merged.preferredWeaponId,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    setLastSyncedUid(user.uid);
    return merged;
  }

  // Same account returning on same device: preserve cloud Souls & equips, union any offline unlocks/stats
  const reconciled = sanitizeCloudAccountProfile(user.uid, {
    ...cloud,
    unlockedCosmetics: [...cloud.unlockedCosmetics, ...guest.unlockedCosmetics],
    unlockedSkillEffects: [...cloud.unlockedSkillEffects, ...guest.unlockedSkillEffects],
    totalRuns: Math.max(cloud.totalRuns, guest.totalRuns),
    totalChestsOpened: Math.max(cloud.totalChestsOpened, guest.totalChestsOpened),
    bestScore: Math.max(cloud.bestScore, localState.bestScore || 0),
    highestFloor: Math.max(cloud.highestFloor, localState.highestFloor || 0),
  });

  const needsWrite =
    !sameStringArray(reconciled.unlockedCosmetics, cloud.unlockedCosmetics) ||
    !sameStringArray(reconciled.unlockedSkillEffects, cloud.unlockedSkillEffects) ||
    reconciled.totalRuns !== cloud.totalRuns ||
    reconciled.totalChestsOpened !== cloud.totalChestsOpened ||
    reconciled.bestScore !== cloud.bestScore ||
    reconciled.highestFloor !== cloud.highestFloor;

  if (needsWrite) {
    try {
      await updateDoc(docRef, {
        displayName: reconciled.displayName,
        souls: reconciled.souls,
        unlockedCosmetics: reconciled.unlockedCosmetics,
        equippedCosmetic: reconciled.equippedCosmetic,
        unlockedSkillEffects: reconciled.unlockedSkillEffects,
        equippedSkillEffect: reconciled.equippedSkillEffect,
        totalRuns: reconciled.totalRuns,
        totalChestsOpened: reconciled.totalChestsOpened,
        bestScore: reconciled.bestScore,
        highestFloor: reconciled.highestFloor,
        preferredHeroClass: reconciled.preferredHeroClass,
        preferredWeaponId: reconciled.preferredWeaponId,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  setLastSyncedUid(user.uid);
  return reconciled;
}

export async function saveCloudAccountProfile(
  uid: string,
  profile: CloudAccountProfile
): Promise<CloudAccountProfile> {
  const sanitized = sanitizeCloudAccountProfile(uid, profile);
  const path = `${USERS_COLLECTION}/${uid}`;
  const docRef = doc(db, USERS_COLLECTION, uid);

  try {
    await updateDoc(docRef, {
      displayName: sanitized.displayName,
      souls: sanitized.souls,
      unlockedCosmetics: sanitized.unlockedCosmetics,
      equippedCosmetic: sanitized.equippedCosmetic,
      unlockedSkillEffects: sanitized.unlockedSkillEffects,
      equippedSkillEffect: sanitized.equippedSkillEffect,
      totalRuns: sanitized.totalRuns,
      totalChestsOpened: sanitized.totalChestsOpened,
      bestScore: sanitized.bestScore,
      highestFloor: sanitized.highestFloor,
      preferredHeroClass: sanitized.preferredHeroClass,
      preferredWeaponId: sanitized.preferredWeaponId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return sanitized;
}

export interface CloudLobbyEntry {
  code: string;
  hostName: string;
  mode: GameMode;
  difficulty: DifficultyKey;
  playersCount: number;
  maxPlayers: number;
  inGame: boolean;
  updatedAt: number;
}

const LOBBIES_COLLECTION = 'lobbies';
const VALID_LOBBY_MODES = new Set<GameMode>(['campaign', 'boss_rush', 'teamwork_practice', 'pvp']);
const VALID_LOBBY_DIFFS = new Set<DifficultyKey>(['easy', 'medium', 'hard', 'cataclysm']);

function parseCloudLobbyDoc(docData: Record<string, unknown>, fallbackCode: string): CloudLobbyEntry | null {
  const code = typeof docData.code === 'string' && /^[A-Z0-9]{4,12}$/.test(docData.code)
    ? docData.code
    : fallbackCode;
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return null;
  if (docData.isPublic === false) return null;

  const expiresAtTs = docData.expiresAt as { toMillis?: () => number } | undefined;
  const expiresMs = expiresAtTs && typeof expiresAtTs.toMillis === 'function' ? expiresAtTs.toMillis() : 0;
  if (expiresMs > 0 && expiresMs < Date.now()) return null;

  const updatedTs = docData.updatedAt as { toMillis?: () => number } | undefined;
  const updatedAt =
    updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : Date.now();

  const rawMode = typeof docData.mode === 'string' ? (docData.mode as GameMode) : 'campaign';
  const mode: GameMode = VALID_LOBBY_MODES.has(rawMode) ? rawMode : 'campaign';
  const rawDiff = typeof docData.difficulty === 'string' ? (docData.difficulty as DifficultyKey) : 'medium';
  const difficulty: DifficultyKey = VALID_LOBBY_DIFFS.has(rawDiff) ? rawDiff : 'medium';

  return {
    code,
    hostName: sanitizeDisplayName(docData.hostName, 'Host'),
    mode,
    difficulty,
    playersCount: clampInt(docData.playersCount, 1, 5),
    maxPlayers: clampInt(docData.maxPlayers, 2, 5),
    inGame: Boolean(docData.inGame),
    updatedAt,
  };
}

export async function publishCloudLobby(entry: Omit<CloudLobbyEntry, 'updatedAt'>): Promise<void> {
  if (!isFirebaseConfigured || !auth.currentUser || auth.currentUser.isAnonymous) return;
  const code = entry.code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (code.length < 4) return;
  const path = `${LOBBIES_COLLECTION}/${code}`;
  const mode: GameMode = VALID_LOBBY_MODES.has(entry.mode) ? entry.mode : 'campaign';
  const difficulty: DifficultyKey = VALID_LOBBY_DIFFS.has(entry.difficulty) ? entry.difficulty : 'medium';
  try {
    await setDoc(doc(db, LOBBIES_COLLECTION, code), {
      code,
      hostUid: auth.currentUser.uid,
      hostName: sanitizeDisplayName(entry.hostName, 'Host'),
      mode,
      difficulty,
      playersCount: clampInt(entry.playersCount, 1, 5),
      maxPlayers: clampInt(entry.maxPlayers, 2, 5),
      inGame: Boolean(entry.inGame),
      isPublic: true,
      expiresAt: Timestamp.fromMillis(Date.now() + 45_000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unpublishCloudLobby(code: string): Promise<void> {
  if (!isFirebaseConfigured || !auth.currentUser || auth.currentUser.isAnonymous) return;
  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (cleanCode.length < 4) return;
  const path = `${LOBBIES_COLLECTION}/${cleanCode}`;
  try {
    await deleteDoc(doc(db, LOBBIES_COLLECTION, cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCloudLobbiesOnce(): Promise<CloudLobbyEntry[]> {
  if (!isFirebaseConfigured) return [];
  const q = query(
    collection(db, LOBBIES_COLLECTION),
    where('isPublic', '==', true),
    limit(40)
  );
  try {
    const snap = await getDocs(q);
    const out: CloudLobbyEntry[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseCloudLobbyDoc(docSnap.data() as Record<string, unknown>, docSnap.id);
      if (parsed) out.push(parsed);
    });
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LOBBIES_COLLECTION);
  }
}

export function subscribeCloudLobbies(onRooms: (rooms: CloudLobbyEntry[]) => void): () => void {
  if (!isFirebaseConfigured) return () => {};
  const q = query(
    collection(db, LOBBIES_COLLECTION),
    where('isPublic', '==', true),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const out: CloudLobbyEntry[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseCloudLobbyDoc(docSnap.data() as Record<string, unknown>, docSnap.id);
        if (parsed) out.push(parsed);
      });
      onRooms(out);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LOBBIES_COLLECTION);
      } catch {
        // Keep PeerJS fallback directory running smoothly
      }
    }
  );
}

