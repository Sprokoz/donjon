import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { COSMETICS_CATALOG, SKILL_EFFECTS_CATALOG, SoulsProfile } from './game/cosmetics';
import { CosmeticId, HeroClassId, SkillEffectId, WeaponClassId } from './game/types';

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

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    if (typeof item === 'string' && VALID_SKILL_EFFECTS.has(item)) {
      seen.add(item as SkillEffectId);
      if (seen.size >= 24) break;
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
  const equippedSkillEffect =
    raw.equippedSkillEffect && unlockedSkillEffects.includes(raw.equippedSkillEffect)
      ? raw.equippedSkillEffect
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

export async function signInWithGoogleAccount(): Promise<User> {
  if (!isFirebaseConfigured) {
    throw new Error('Cloud accounts are not configured.');
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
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

  const fallbackName = sanitizeDisplayName(
    localState.displayName && localState.displayName !== 'Player'
      ? localState.displayName
      : user.displayName || localState.displayName || 'Slayer',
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
