import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, firestoreDb, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ActiveSection,
  AuthSession,
  ChatMessage,
  ClubDatabase,
  ClubSettings,
  ComputedFine,
  ManualFine,
  MatchRecord,
  NewsPost,
  Player,
  PlayerWithStats,
  Tournament,
} from '../types';
import {
  ClubMilestones,
  computeClubMilestones,
  computeDisciplineFines,
  computeHeadToHead,
  computePlayerMilestones,
  computePlayersWithStats,
  HeadToHeadRecord,
  PlayerMilestoneRecord,
} from '../utils/clubEngine';
import {
  DEFAULT_CLUB_SETTINGS,
  OWNER_EMAIL,
  STARTER_MATCHES,
  STARTER_PLAYERS,
  STARTER_TOURNAMENTS,
} from '../utils/starterData';

interface ClubContextValue {
  db: ClubDatabase | null;
  loading: boolean;
  error: string | null;
  authReady: boolean;
  hasSeeded: boolean;
  session: AuthSession;
  activeSection: ActiveSection;
  setActiveSection: (section: ActiveSection) => void;
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
  playersWithStats: PlayerWithStats[];
  clubMilestones: ClubMilestones | null;
  playerMilestones: PlayerMilestoneRecord[];
  headToHead: HeadToHeadRecord[];
  fines: ComputedFine[];
  refreshClub: () => Promise<void>;
  loginWithGoogle: () => Promise<AuthSession>;
  logout: () => Promise<void>;
  seedStarterData: () => Promise<void>;
  uploadImageFile: (file: File) => Promise<string>;
  updateSettings: (settings: ClubSettings) => Promise<void>;
  createPlayer: (player: Omit<Player, 'id' | 'createdAt'>) => Promise<Player>;
  updatePlayer: (id: string, player: Partial<Player>) => Promise<void>;
  deletePlayer: (id: string) => Promise<void>;
  createMatch: (match: Omit<MatchRecord, 'id' | 'gameNumber'> & { gameNumber?: number }) => Promise<MatchRecord>;
  updateMatch: (id: string, match: Partial<MatchRecord>) => Promise<void>;
  deleteMatch: (id: string) => Promise<void>;
  createTournament: (tournament: Omit<Tournament, 'id'>) => Promise<Tournament>;
  updateTournament: (id: string, tournament: Partial<Tournament>) => Promise<void>;
  deleteTournament: (id: string) => Promise<void>;
  createManualFine: (payload: {
    playerId: string;
    reason: 'inappropriate_behavior' | 'no_show';
    opponentTeam: string;
    gameNumber: number;
    date: string;
  }) => Promise<void>;
  toggleFinePaid: (fineId: string) => Promise<void>;
  deleteManualFine: (fineId: string) => Promise<void>;
  createNewsPost: (payload: { title: string; body: string; photoUrl?: string }) => Promise<void>;
  deleteNewsPost: (id: string) => Promise<void>;
  sendChatMessage: (payload: { senderName?: string; text: string }) => Promise<void>;
  deleteChatMessage: (id: string) => Promise<void>;
  grantAccessEmail: (email: string) => Promise<void>;
  revokeAccessEmail: (email: string) => Promise<void>;
}

const ClubContext = createContext<ClubContextValue | null>(null);

export function useClub() {
  const ctx = useContext(ClubContext);
  if (!ctx) throw new Error('useClub must be used inside ClubProvider');
  return ctx;
}

function createSafeId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${raw}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

const MAX_IMAGE_DATA_URL_LENGTH = 250000;
const TARGET_IMAGE_DATA_URL_LENGTH = 180000;

async function loadImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode this image file. Please try JPG, PNG, or WebP.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error('Please choose a valid non-empty image file.');
  }

  const source = await loadImageSource(file);
  try {
    let maxDim = 720;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas is unavailable in this browser.');
    }

    const encodeAt = (mime: 'image/webp' | 'image/jpeg', quality: number) =>
      canvas.toDataURL(mime, quality);

    const qualities = [0.84, 0.72, 0.6, 0.48, 0.36];
    for (let scaleAttempt = 0; scaleAttempt < 4; scaleAttempt++) {
      const scale = Math.min(1, maxDim / Math.max(source.width, source.height, 1));
      const targetW = Math.max(1, Math.round(source.width * scale));
      const targetH = Math.max(1, Math.round(source.height * scale));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      source.draw(ctx, targetW, targetH);

      for (const quality of qualities) {
        let dataUrl = encodeAt('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = encodeAt('image/jpeg', quality);
        }
        if (dataUrl.length <= TARGET_IMAGE_DATA_URL_LENGTH) {
          return dataUrl;
        }
      }
      maxDim = Math.round(maxDim * 0.7);
    }

    const fallback = encodeAt('image/jpeg', 0.3);
    if (fallback.length > MAX_IMAGE_DATA_URL_LENGTH) {
      throw new Error('Image could not be compressed small enough for storage.');
    }
    return fallback;
  } finally {
    source.cleanup();
  }
}

function validateImageUrlLength(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error('Image data exceeds maximum allowed size.');
  }
  return trimmed;
}

async function resolveAuthSession(user: User | null): Promise<AuthSession> {
  if (!user || !user.email || !user.emailVerified) {
    return {
      authenticated: false,
      email: null,
      displayName: null,
      isOwner: false,
      isAdmin: false,
    };
  }
  const emailLower = user.email.toLowerCase();
  const isOwner = emailLower === OWNER_EMAIL.toLowerCase();
  let isAuthorized = false;
  if (!isOwner) {
    const adminPath = `admins/${emailLower}`;
    try {
      const adminSnap = await getDoc(doc(firestoreDb, 'admins', emailLower));
      isAuthorized = adminSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, adminPath);
    }
  }
  return {
    authenticated: true,
    email: emailLower,
    displayName: (user.displayName || (isOwner ? 'DRAGON' : emailLower.split('@')[0])).slice(0, 40),
    isOwner,
    isAdmin: isOwner || isAuthorized,
  };
}

export const ClubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<ClubDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [hasSeeded, setHasSeeded] = useState(true);
  const [session, setSession] = useState<AuthSession>({
    authenticated: false,
    email: null,
    displayName: null,
    isOwner: false,
    isAdmin: false,
  });
  const [activeSection, setActiveSection] = useState<ActiveSection>('profile');
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const loadClubFromFirestore = useCallback(async (currentSession: AuthSession) => {
    try {
      let settings: ClubSettings = DEFAULT_CLUB_SETTINGS;
      try {
        const settingsSnap = await getDoc(doc(firestoreDb, 'club', 'settings'));
        if (settingsSnap.exists()) {
          const d = settingsSnap.data();
          settings = {
            name: String(d.name || DEFAULT_CLUB_SETTINGS.name),
            slogan: String(d.slogan ?? DEFAULT_CLUB_SETTINGS.slogan),
            estDate: String(d.estDate ?? DEFAULT_CLUB_SETTINGS.estDate),
            homeGround: String(d.homeGround ?? DEFAULT_CLUB_SETTINGS.homeGround),
            logoUrl: String(d.logoUrl || DEFAULT_CLUB_SETTINGS.logoUrl),
            theme: d.theme || DEFAULT_CLUB_SETTINGS.theme,
            trophiesManual: {
              first: Number(d.trophiesManual?.first ?? 0),
              second: Number(d.trophiesManual?.second ?? 0),
              third: Number(d.trophiesManual?.third ?? 0),
            },
          };
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'club/settings');
      }

      try {
        const metaSnap = await getDoc(doc(firestoreDb, 'club', 'meta'));
        setHasSeeded(metaSnap.exists() && Boolean(metaSnap.data()?.seeded));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'club/meta');
      }

      let players: Player[] = [];
      try {
        const snap = await getDocs(query(collection(firestoreDb, 'players'), limit(100)));
        players = snap.docs.map((docSnap) => {
          const p = docSnap.data();
          return {
            id: String(p.id || docSnap.id),
            name: String(p.name || ''),
            age: Number(p.age || 20),
            positions: Array.isArray(p.positions) ? p.positions : ['CM'],
            jerseyNumber: Number(p.jerseyNumber || 10),
            leadershipRole: p.leadershipRole || 'none',
            photoUrl: p.photoUrl ? String(p.photoUrl) : undefined,
            baseStats: p.baseStats || {
              goals: 0,
              assists: 0,
              gamesPlayed: 0,
              hatTricks: 0,
              motm: 0,
              penaltiesScored: 0,
              yellowCards: 0,
              redCards: 0,
              cleanSheets: 0,
            },
            createdAt: toIsoString(p.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'players');
      }

      let matches: MatchRecord[] = [];
      try {
        const snap = await getDocs(query(collection(firestoreDb, 'matches'), limit(200)));
        matches = snap.docs.map((docSnap) => docSnap.data() as MatchRecord);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'matches');
      }

      let tournaments: Tournament[] = [];
      try {
        const snap = await getDocs(query(collection(firestoreDb, 'tournaments'), limit(100)));
        tournaments = snap.docs.map((docSnap) => docSnap.data() as Tournament);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'tournaments');
      }

      let manualFines: ManualFine[] = [];
      try {
        const snap = await getDocs(query(collection(firestoreDb, 'manualFines'), limit(200)));
        manualFines = snap.docs.map((docSnap) => docSnap.data() as ManualFine);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'manualFines');
      }

      const paidFines: Record<string, string> = {};
      try {
        const snap = await getDocs(query(collection(firestoreDb, 'paidFines'), limit(300)));
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          paidFines[String(d.id || docSnap.id)] = toIsoString(d.paidAt);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'paidFines');
      }

      let news: NewsPost[] = [];
      try {
        const snap = await getDocs(
          query(collection(firestoreDb, 'news'), orderBy('createdAt', 'desc'), limit(50))
        );
        news = snap.docs.map((docSnap) => {
          const n = docSnap.data();
          return {
            id: String(n.id || docSnap.id),
            title: String(n.title || ''),
            body: String(n.body || ''),
            photoUrl: n.photoUrl ? String(n.photoUrl) : undefined,
            authorName: String(n.authorName || 'DRAGON'),
            createdAt: toIsoString(n.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'news');
      }

      let chat: ChatMessage[] = [];
      try {
        const snap = await getDocs(
          query(collection(firestoreDb, 'chat'), orderBy('createdAt', 'desc'), limit(100))
        );
        chat = snap.docs
          .map((docSnap) => {
            const c = docSnap.data();
            return {
              id: String(c.id || docSnap.id),
              senderName: String(c.senderName || 'Supporter'),
              isAdmin: Boolean(c.isAdmin),
              text: String(c.text || ''),
              createdAt: toIsoString(c.createdAt),
            };
          })
          .reverse();
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'chat');
      }

      let authorizedEmails: string[] = [];
      if (currentSession.isAdmin) {
        try {
          const snap = await getDocs(query(collection(firestoreDb, 'admins'), limit(100)));
          authorizedEmails = snap.docs.map((docSnap) => String(docSnap.data().email || docSnap.id));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'admins');
        }
      }

      setDb({
        settings,
        players,
        matches,
        tournaments,
        manualFines,
        paidFines,
        news,
        chat,
        accessControl: {
          ownerEmail: currentSession.isAdmin ? OWNER_EMAIL : '',
          authorizedEmails,
        },
      });
      setError(null);
      if (!currentSession.isAdmin && (activeSection === 'settings' || activeSection === 'access')) {
        setActiveSection('profile');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load club data.');
    } finally {
      setLoading(false);
    }
  }, [activeSection]);

  const refreshClub = useCallback(async () => {
    const resolved = await resolveAuthSession(auth.currentUser);
    setSession(resolved);
    await loadClubFromFirestore(resolved);
  }, [loadClubFromFirestore]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      try {
        const resolved = await resolveAuthSession(user);
        setSession(resolved);
        await loadClubFromFirestore(resolved);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Authentication initialization error.');
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [loadClubFromFirestore]);

  // Apply selected club theme to document root
  useEffect(() => {
    const theme = db?.settings?.theme || 'crimson-obsidian';
    document.documentElement.setAttribute('data-theme', theme);
    if (db?.settings?.name) {
      document.title = `${db.settings.name} — Official Club Portal`;
    }
  }, [db?.settings?.theme, db?.settings?.name]);

  // Live onSnapshot chat listener only when auth is ready and user is authenticated
  const currentUid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const chatQuery = query(
      collection(firestoreDb, 'chat'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      chatQuery,
      (snapshot) => {
        const liveChat: ChatMessage[] = snapshot.docs
          .map((docSnap) => {
            const c = docSnap.data();
            return {
              id: String(c.id || docSnap.id),
              senderName: String(c.senderName || 'Supporter'),
              isAdmin: Boolean(c.isAdmin),
              text: String(c.text || ''),
              createdAt: toIsoString(c.createdAt),
            };
          })
          .reverse();
        setDb((prev) => (prev ? { ...prev, chat: liveChat } : prev));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'chat');
      }
    );
    return unsubscribe;
  }, [authReady, currentUid]);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const resolved = await resolveAuthSession(cred.user);
    setSession(resolved);
    await loadClubFromFirestore(resolved);
    return resolved;
  }, [loadClubFromFirestore]);

  const logout = useCallback(async () => {
    await signOut(auth);
    const guestSession: AuthSession = {
      authenticated: false,
      email: null,
      displayName: null,
      isOwner: false,
      isAdmin: false,
    };
    setSession(guestSession);
    if (activeSection === 'settings' || activeSection === 'access') {
      setActiveSection('profile');
    }
    await loadClubFromFirestore(guestSession);
  }, [activeSection, loadClubFromFirestore]);

  const seedStarterData = useCallback(async () => {
    if (!session.isAdmin) {
      throw new Error('Admin access required to initialize starter club data.');
    }
    const metaRef = doc(firestoreDb, 'club', 'meta');
    const existingMeta = await getDoc(metaRef);
    if (existingMeta.exists()) {
      setHasSeeded(true);
      return;
    }

    const batch = writeBatch(firestoreDb);

    // 1. club/settings
    batch.set(doc(firestoreDb, 'club', 'settings'), {
      ...DEFAULT_CLUB_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    // 2. club/meta sentinel
    batch.set(metaRef, {
      seeded: true,
      seededAt: serverTimestamp(),
    });

    // 3-6. 4 starter players
    for (const p of STARTER_PLAYERS) {
      batch.set(doc(firestoreDb, 'players', p.id), {
        ...p,
        createdAt: serverTimestamp(),
      });
    }

    // 7. 1 starter tournament
    for (const t of STARTER_TOURNAMENTS) {
      batch.set(doc(firestoreDb, 'tournaments', t.id), stripUndefined(t));
    }

    // 8-9. 2 starter matches
    for (const m of STARTER_MATCHES) {
      batch.set(doc(firestoreDb, 'matches', m.id), stripUndefined(m));
    }

    // 10. 1 starter news post
    const uid = auth.currentUser?.uid || 'owner';
    batch.set(doc(firestoreDb, 'news', 'n_1'), {
      id: 'n_1',
      title: 'DRAGONS FC Clinch the Vehari Champions Tri-Series on Penalties',
      body: 'In an unforgettable floodlit final against Multan Eagles, Dragons FC fought back twice to level at 2-2 before goalkeeper Hamza Tariq saved penalties in the shootout to bring home the trophy.',
      authorName: session.displayName || 'DRAGON',
      authorUid: uid,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      setHasSeeded(true);
      await loadClubFromFirestore(session);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'starter-seed-batch');
    }
  }, [session, loadClubFromFirestore]);

  const uploadImageFile = useCallback(async (file: File) => {
    return compressImageToDataUrl(file);
  }, []);

  const updateSettings = useCallback(
    async (settings: ClubSettings) => {
      const sanitizedLogo = validateImageUrlLength(settings.logoUrl) || DEFAULT_CLUB_SETTINGS.logoUrl;
      const sanitized: ClubSettings = {
        name: String(settings.name || 'DRAGONS FC').trim().slice(0, 60) || 'DRAGONS FC',
        slogan: String(settings.slogan ?? '').trim().slice(0, 140),
        estDate: String(settings.estDate ?? '').trim().slice(0, 40),
        homeGround: String(settings.homeGround ?? '').trim().slice(0, 100),
        logoUrl: sanitizedLogo,
        theme: settings.theme || 'crimson-obsidian',
        trophiesManual: {
          first: Math.max(0, Number(settings.trophiesManual?.first) || 0),
          second: Math.max(0, Number(settings.trophiesManual?.second) || 0),
          third: Math.max(0, Number(settings.trophiesManual?.third) || 0),
        },
      };
      try {
        await setDoc(doc(firestoreDb, 'club', 'settings'), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        setDb((prev) => (prev ? { ...prev, settings: sanitized } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'club/settings');
      }
    },
    []
  );

  const createPlayer = useCallback(
    async (player: Omit<Player, 'id' | 'createdAt'>) => {
      const id = createSafeId('p');
      const role =
        player.leadershipRole === 'captain' || player.leadershipRole === 'vice_captain'
          ? player.leadershipRole
          : ('none' as const);

      const batch = writeBatch(firestoreDb);
      if ((role === 'captain' || role === 'vice_captain') && db) {
        for (const existing of db.players) {
          if (existing.leadershipRole === role) {
            batch.update(doc(firestoreDb, 'players', existing.id), { leadershipRole: 'none' });
          }
        }
      }

      const cleanPayload = stripUndefined({
        id,
        name: String(player.name).trim().slice(0, 60),
        age: Math.max(10, Math.min(70, Number(player.age) || 20)),
        positions:
          Array.isArray(player.positions) && player.positions.length > 0
            ? player.positions.slice(0, 12)
            : ['CM'],
        jerseyNumber: Math.max(1, Math.min(99, Number(player.jerseyNumber) || 10)),
        leadershipRole: role,
        photoUrl: validateImageUrlLength(player.photoUrl),
        baseStats: {
          goals: Math.max(0, Number(player.baseStats?.goals) || 0),
          assists: Math.max(0, Number(player.baseStats?.assists) || 0),
          gamesPlayed: Math.max(0, Number(player.baseStats?.gamesPlayed) || 0),
          hatTricks: Math.max(0, Number(player.baseStats?.hatTricks) || 0),
          motm: Math.max(0, Number(player.baseStats?.motm) || 0),
          penaltiesScored: Math.max(0, Number(player.baseStats?.penaltiesScored) || 0),
          yellowCards: Math.max(0, Number(player.baseStats?.yellowCards) || 0),
          redCards: Math.max(0, Number(player.baseStats?.redCards) || 0),
          cleanSheets: Math.max(0, Number(player.baseStats?.cleanSheets) || 0),
        },
        createdAt: serverTimestamp(),
      });

      batch.set(doc(firestoreDb, 'players', id), cleanPayload);

      try {
        await batch.commit();
        await loadClubFromFirestore(session);
        return {
          ...(cleanPayload as Omit<Player, 'createdAt'>),
          createdAt: new Date().toISOString(),
        } as Player;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `players/${id}`);
      }
    },
    [db, session, loadClubFromFirestore]
  );

  const updatePlayer = useCallback(
    async (id: string, player: Partial<Player>) => {
      if (!db) return;
      const existing = db.players.find((x) => x.id === id);
      if (!existing) throw new Error('Player not found.');

      const nextRole =
        player.leadershipRole !== undefined
          ? player.leadershipRole === 'captain' || player.leadershipRole === 'vice_captain'
            ? player.leadershipRole
            : ('none' as const)
          : existing.leadershipRole || ('none' as const);

      const batch = writeBatch(firestoreDb);
      if (nextRole === 'captain' || nextRole === 'vice_captain') {
        for (const other of db.players) {
          if (other.id !== id && other.leadershipRole === nextRole) {
            batch.update(doc(firestoreDb, 'players', other.id), { leadershipRole: 'none' });
          }
        }
      }

      const updates: Record<string, unknown> = {
        name: String(player.name ?? existing.name).trim().slice(0, 60),
        age: Math.max(10, Math.min(70, Number(player.age ?? existing.age))),
        positions:
          Array.isArray(player.positions) && player.positions.length > 0
            ? player.positions.slice(0, 12)
            : existing.positions,
        jerseyNumber: Math.max(1, Math.min(99, Number(player.jerseyNumber ?? existing.jerseyNumber))),
        leadershipRole: nextRole,
        baseStats: player.baseStats ?? existing.baseStats,
      };

      if (player.photoUrl !== undefined) {
        const validated = validateImageUrlLength(player.photoUrl);
        updates.photoUrl = validated ? validated : deleteField();
      }

      batch.update(doc(firestoreDb, 'players', id), updates);

      try {
        await batch.commit();
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `players/${id}`);
      }
    },
    [db, session, loadClubFromFirestore]
  );

  const deletePlayer = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(firestoreDb, 'players', id));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `players/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const createMatch = useCallback(
    async (match: Omit<MatchRecord, 'id' | 'gameNumber'> & { gameNumber?: number }) => {
      const id = createSafeId('m');
      const maxGameNum = (db?.matches || []).reduce((max, item) => Math.max(max, item.gameNumber), 0);
      const newMatch: MatchRecord = stripUndefined({
        id,
        gameNumber: Math.max(1, Number(match.gameNumber) || maxGameNum + 1),
        date: String(match.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
        matchScope: match.matchScope === 'interclub' ? 'interclub' : 'external',
        teamAName: String(match.teamAName || 'DRAGONS 🍁').trim().slice(0, 80),
        teamBName: String(match.teamBName || 'Opponent').trim().slice(0, 80),
        tournamentId: match.tournamentId ? String(match.tournamentId).slice(0, 128) : undefined,
        tournamentName: match.tournamentName ? String(match.tournamentName).slice(0, 100) : undefined,
        stageLabel: match.stageLabel ? String(match.stageLabel).slice(0, 60) : undefined,
        homeScore: Math.max(0, Number(match.homeScore) || 0),
        awayScore: Math.max(0, Number(match.awayScore) || 0),
        decidedByPenalties: Boolean(match.decidedByPenalties),
        penaltyWinnerSide: match.decidedByPenalties ? match.penaltyWinnerSide : undefined,
        penaltyShootout: Array.isArray(match.penaltyShootout) ? match.penaltyShootout.slice(0, 40) : [],
        goals: Array.isArray(match.goals) ? match.goals.slice(0, 100) : [],
        cards: Array.isArray(match.cards) ? match.cards.slice(0, 50) : [],
        lineupPlayerIds: Array.isArray(match.lineupPlayerIds) ? match.lineupPlayerIds.slice(0, 50) : [],
        cleanSheetPlayerIds: Array.isArray(match.cleanSheetPlayerIds) ? match.cleanSheetPlayerIds.slice(0, 50) : [],
        motmPlayerId: match.motmPlayerId ? String(match.motmPlayerId).slice(0, 128) : undefined,
        motmPlayerName: match.motmPlayerName ? String(match.motmPlayerName).slice(0, 60) : undefined,
        notes: match.notes ? String(match.notes).slice(0, 400) : undefined,
      });

      try {
        await setDoc(doc(firestoreDb, 'matches', id), newMatch);
        await loadClubFromFirestore(session);
        return newMatch;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `matches/${id}`);
      }
    },
    [db?.matches, session, loadClubFromFirestore]
  );

  const updateMatch = useCallback(
    async (id: string, match: Partial<MatchRecord>) => {
      if (!db) return;
      const existing = db.matches.find((x) => x.id === id);
      if (!existing) throw new Error('Match not found.');

      const merged = { ...existing, ...match, id: existing.id };
      const updates: Record<string, unknown> = {
        gameNumber: Math.max(1, Number(merged.gameNumber)),
        date: String(merged.date).slice(0, 20),
        matchScope: merged.matchScope === 'interclub' ? 'interclub' : 'external',
        teamAName: String(merged.teamAName).trim().slice(0, 80),
        teamBName: String(merged.teamBName).trim().slice(0, 80),
        homeScore: Math.max(0, Number(merged.homeScore)),
        awayScore: Math.max(0, Number(merged.awayScore)),
        decidedByPenalties: Boolean(merged.decidedByPenalties),
        penaltyShootout: Array.isArray(merged.penaltyShootout) ? merged.penaltyShootout.slice(0, 40) : [],
        goals: Array.isArray(merged.goals) ? stripUndefined(merged.goals.slice(0, 100)) : [],
        cards: Array.isArray(merged.cards) ? stripUndefined(merged.cards.slice(0, 50)) : [],
        lineupPlayerIds: Array.isArray(merged.lineupPlayerIds) ? merged.lineupPlayerIds.slice(0, 50) : [],
        cleanSheetPlayerIds: Array.isArray(merged.cleanSheetPlayerIds) ? merged.cleanSheetPlayerIds.slice(0, 50) : [],
        tournamentId: merged.tournamentId ? String(merged.tournamentId).slice(0, 128) : deleteField(),
        tournamentName: merged.tournamentName ? String(merged.tournamentName).slice(0, 100) : deleteField(),
        stageLabel: merged.stageLabel ? String(merged.stageLabel).slice(0, 60) : deleteField(),
        penaltyWinnerSide: merged.decidedByPenalties && merged.penaltyWinnerSide ? merged.penaltyWinnerSide : deleteField(),
        motmPlayerId: merged.motmPlayerId ? String(merged.motmPlayerId).slice(0, 128) : deleteField(),
        motmPlayerName: merged.motmPlayerName ? String(merged.motmPlayerName).slice(0, 60) : deleteField(),
        notes: merged.notes ? String(merged.notes).slice(0, 400) : deleteField(),
      };

      try {
        await updateDoc(doc(firestoreDb, 'matches', id), updates);
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `matches/${id}`);
      }
    },
    [db, session, loadClubFromFirestore]
  );

  const deleteMatch = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(firestoreDb, 'matches', id));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `matches/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const createTournament = useCallback(
    async (tournament: Omit<Tournament, 'id'>) => {
      const id = createSafeId('t');
      const newTournament: Tournament = stripUndefined({
        id,
        name: String(tournament.name).trim().slice(0, 80),
        format: tournament.format || 'league',
        scope: tournament.scope === 'interclub' ? 'interclub' : 'external',
        teams:
          Array.isArray(tournament.teams) && tournament.teams.length > 0
            ? tournament.teams.slice(0, 32)
            : ['DRAGONS 🍁'],
        status: tournament.status === 'completed' ? 'completed' : 'ongoing',
        startDate: String(tournament.startDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
        clubPlacement: tournament.clubPlacement,
        otherFixtures: Array.isArray(tournament.otherFixtures) ? tournament.otherFixtures.slice(0, 100) : [],
        awards: tournament.awards || {},
      });

      try {
        await setDoc(doc(firestoreDb, 'tournaments', id), newTournament);
        await loadClubFromFirestore(session);
        return newTournament;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `tournaments/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const updateTournament = useCallback(
    async (id: string, tournament: Partial<Tournament>) => {
      if (!db) return;
      const existing = db.tournaments.find((x) => x.id === id);
      if (!existing) throw new Error('Tournament not found.');

      const merged = { ...existing, ...tournament, id: existing.id };
      const updates: Record<string, unknown> = {
        name: String(merged.name).trim().slice(0, 80),
        format: merged.format,
        scope: merged.scope,
        teams: merged.teams.slice(0, 32),
        status: merged.status,
        startDate: String(merged.startDate).slice(0, 20),
        otherFixtures: stripUndefined((merged.otherFixtures || []).slice(0, 100)),
        awards: stripUndefined(merged.awards || {}),
        clubPlacement: merged.clubPlacement ? merged.clubPlacement : deleteField(),
      };

      try {
        await updateDoc(doc(firestoreDb, 'tournaments', id), updates);
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `tournaments/${id}`);
      }
    },
    [db, session, loadClubFromFirestore]
  );

  const deleteTournament = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(firestoreDb, 'tournaments', id));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tournaments/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const createManualFine = useCallback(
    async (payload: {
      playerId: string;
      reason: 'inappropriate_behavior' | 'no_show';
      opponentTeam: string;
      gameNumber: number;
      date: string;
    }) => {
      const player = db?.players.find((p) => p.id === payload.playerId);
      if (!player) throw new Error('Valid player is required.');

      const id = createSafeId('manual');
      const reason = payload.reason === 'no_show' ? 'no_show' : 'inappropriate_behavior';
      const fine: ManualFine = {
        id,
        playerId: player.id,
        playerName: player.name.slice(0, 60),
        reason,
        amount: reason === 'no_show' ? 200 : 100,
        opponentTeam: String(payload.opponentTeam || 'Club Session').trim().slice(0, 80),
        gameNumber: Math.max(1, Number(payload.gameNumber) || 1),
        date: String(payload.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
      };

      try {
        await setDoc(doc(firestoreDb, 'manualFines', id), fine);
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `manualFines/${id}`);
      }
    },
    [db?.players, session, loadClubFromFirestore]
  );

  const toggleFinePaid = useCallback(
    async (fineId: string) => {
      const isPaid = Boolean(db?.paidFines[fineId]);
      try {
        if (isPaid) {
          await deleteDoc(doc(firestoreDb, 'paidFines', fineId));
        } else {
          await setDoc(doc(firestoreDb, 'paidFines', fineId), {
            id: fineId,
            paidAt: serverTimestamp(),
          });
        }
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, isPaid ? OperationType.DELETE : OperationType.CREATE, `paidFines/${fineId}`);
      }
    },
    [db?.paidFines, session, loadClubFromFirestore]
  );

  const deleteManualFine = useCallback(
    async (fineId: string) => {
      const batch = writeBatch(firestoreDb);
      batch.delete(doc(firestoreDb, 'manualFines', fineId));
      if (db?.paidFines[fineId]) {
        batch.delete(doc(firestoreDb, 'paidFines', fineId));
      }
      try {
        await batch.commit();
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `manualFines/${fineId}`);
      }
    },
    [db?.paidFines, session, loadClubFromFirestore]
  );

  const createNewsPost = useCallback(
    async (payload: { title: string; body: string; photoUrl?: string }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Authentication required.');
      const id = createSafeId('n');
      const post = stripUndefined({
        id,
        title: String(payload.title).trim().slice(0, 140),
        body: String(payload.body).trim().slice(0, 4000),
        photoUrl: validateImageUrlLength(payload.photoUrl),
        authorName: (session.displayName || 'DRAGON').slice(0, 60),
        authorUid: uid,
        createdAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(firestoreDb, 'news', id), post);
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `news/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const deleteNewsPost = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(firestoreDb, 'news', id));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `news/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const sendChatMessage = useCallback(
    async (payload: { senderName?: string; text: string }) => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with Google before posting to chat.');
      }
      const id = createSafeId('chat');
      const senderName = (payload.senderName?.trim() || session.displayName || 'Supporter').slice(0, 40);
      const text = payload.text.trim().slice(0, 600);
      if (!text) return;

      try {
        await setDoc(doc(firestoreDb, 'chat', id), {
          id,
          senderName,
          senderUid: user.uid,
          isAdmin: session.isAdmin,
          text,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `chat/${id}`);
      }
    },
    [session.displayName, session.isAdmin]
  );

  const deleteChatMessage = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(firestoreDb, 'chat', id));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chat/${id}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const grantAccessEmail = useCallback(
    async (email: string) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        throw new Error('Please enter a valid email address.');
      }
      if (normalized === OWNER_EMAIL.toLowerCase()) {
        throw new Error('DRAGON already holds permanent owner access.');
      }
      if (db?.accessControl.authorizedEmails.some((e) => e.toLowerCase() === normalized)) {
        return;
      }
      const grantedBy = auth.currentUser?.email?.toLowerCase();
      if (!grantedBy) throw new Error('Authentication required.');

      try {
        await setDoc(doc(firestoreDb, 'admins', normalized), {
          email: normalized.slice(0, 160),
          grantedBy: grantedBy.slice(0, 160),
          createdAt: serverTimestamp(),
        });
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `admins/${normalized}`);
      }
    },
    [db?.accessControl.authorizedEmails, session, loadClubFromFirestore]
  );

  const revokeAccessEmail = useCallback(
    async (email: string) => {
      const normalized = email.trim().toLowerCase();
      try {
        await deleteDoc(doc(firestoreDb, 'admins', normalized));
        await loadClubFromFirestore(session);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `admins/${normalized}`);
      }
    },
    [session, loadClubFromFirestore]
  );

  const playersWithStats = useMemo(
    () => (db ? computePlayersWithStats(db.players, db.matches) : []),
    [db]
  );

  const clubMilestones = useMemo(
    () => (db ? computeClubMilestones(db.matches, db.tournaments, db.settings) : null),
    [db]
  );

  const playerMilestones = useMemo(
    () => computePlayerMilestones(playersWithStats),
    [playersWithStats]
  );

  const headToHead = useMemo(
    () => (db ? computeHeadToHead(db.matches) : []),
    [db]
  );

  const fines = useMemo(() => (db ? computeDisciplineFines(db) : []), [db]);

  const value: ClubContextValue = {
    db,
    loading,
    error,
    authReady,
    hasSeeded,
    session,
    activeSection,
    setActiveSection,
    loginModalOpen,
    setLoginModalOpen,
    playersWithStats,
    clubMilestones,
    playerMilestones,
    headToHead,
    fines,
    refreshClub,
    loginWithGoogle,
    logout,
    seedStarterData,
    uploadImageFile,
    updateSettings,
    createPlayer,
    updatePlayer,
    deletePlayer,
    createMatch,
    updateMatch,
    deleteMatch,
    createTournament,
    updateTournament,
    deleteTournament,
    createManualFine,
    toggleFinePaid,
    deleteManualFine,
    createNewsPost,
    deleteNewsPost,
    sendChatMessage,
    deleteChatMessage,
    grantAccessEmail,
    revokeAccessEmail,
  };

  return <ClubContext.Provider value={value}>{children}</ClubContext.Provider>;
};
