/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SealedEnvelope } from './components/SealedEnvelope';
import { LetterSheet } from './components/LetterSheet';
import { FeelingsCard } from './components/FeelingsCard';
import {
  PrivateWorld,
  type LoveNoteItem,
  type PartnerRole,
} from './components/PrivateWorld';
import { RainyTourPage } from './components/RainyTourPage';
import { CandlelightDinnerPage } from './components/CandlelightDinnerPage';
import { VolleyballPage } from './components/VolleyballPage';
import { HomeTourPage } from './components/HomeTourPage';
import { TourSection, type TourDestination } from './components/TourSection';
import { CelebrationCanvas } from './components/CelebrationCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { playCelebrationChime } from './utils/soundChime';
import {
  auth,
  db,
  ensureAnonymousSession,
  handleFirestoreError,
  OperationType,
  SECRET_PASSCODE,
  SECRET_ROOM_ID,
} from './firebase';

const ACCEPT_KEY = 'khushi_letter_accepted_2026';
const REPLY_KEY = 'khushi_letter_reply_2026';
const UNLOCK_KEY = 'khushi_secret_unlocked_2026';
const ROLE_KEY = 'khushi_active_role_2026';

function formatMessageTime(date: Date): string {
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  if (isToday) {
    return `Today, ${timePart}`;
  }

  const datePart = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  return `${datePart}, ${timePart}`;
}

function formatShortTime(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return formatMessageTime(ts.toDate());
  }
  return formatMessageTime(new Date());
}

function getTimestampMillis(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  return Date.now();
}

export default function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTour, setActiveTour] = useState<TourDestination | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [activeRole, setActiveRole] = useState<PartnerRole>(() => {
    try {
      return localStorage.getItem(ROLE_KEY) === 'partner' ? 'partner' : 'khushi';
    } catch {
      return 'khushi';
    }
  });

  const [authUid, setAuthUid] = useState<string | null>(null);
  const [roomDocExists, setRoomDocExists] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const [acceptedDate, setAcceptedDate] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACCEPT_KEY);
    } catch {
      return null;
    }
  });

  const [replyNote, setReplyNote] = useState<string>(() => {
    try {
      return localStorage.getItem(REPLY_KEY) || '';
    } catch {
      return '';
    }
  });

  const [notes, setNotes] = useState<LoveNoteItem[]>([]);
  const allSortedNoteIdsRef = useRef<string[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUid(user?.uid ?? null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isUnlocked || authUid) return;
    void ensureAnonymousSession().catch((error) => {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setSyncWarning(
          'Enable "Anonymous" sign-in in Firebase Console → Authentication → Sign-in method to sync notes across both phones.',
        );
      }
    });
  }, [isUnlocked, authUid]);

  useEffect(() => {
    try {
      if (isUnlocked) {
        localStorage.setItem(UNLOCK_KEY, 'true');
      } else {
        localStorage.removeItem(UNLOCK_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isUnlocked]);

  useEffect(() => {
    try {
      localStorage.setItem(ROLE_KEY, activeRole);
    } catch {
      // Ignore storage errors
    }
  }, [activeRole]);

  useEffect(() => {
    try {
      if (acceptedDate) {
        localStorage.setItem(ACCEPT_KEY, acceptedDate);
      } else {
        localStorage.removeItem(ACCEPT_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [acceptedDate]);

  useEffect(() => {
    try {
      if (replyNote) {
        localStorage.setItem(REPLY_KEY, replyNote);
      } else {
        localStorage.removeItem(REPLY_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [replyNote]);

  // Live Firestore subscriptions once unlocked & anonymous session active
  useEffect(() => {
    if (!isUnlocked || !authUid) return;

    const roomPath = `rooms/${SECRET_ROOM_ID}`;
    const roomRef = doc(db, 'rooms', SECRET_ROOM_ID);

    const unsubRoom = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setRoomDocExists(true);
          const data = snapshot.data();
          const remoteAccepted = Boolean(data.letterAccepted);
          const remoteDate =
            typeof data.letterAcceptedAt === 'string' && data.letterAcceptedAt
              ? data.letterAcceptedAt
              : null;
          setAcceptedDate(remoteAccepted ? remoteDate || '12 Dec 2026' : null);
          if (typeof data.letterReply === 'string') {
            setReplyNote(data.letterReply);
          }
        } else {
          setRoomDocExists(false);
        }
      },
      (error) => {
        setSyncWarning('Unable to read synced keepsake right now.');
        handleFirestoreError(error, OperationType.GET, roomPath);
      },
    );

    const notesPath = `${roomPath}/notes`;
    const notesQuery = query(
      collection(db, 'rooms', SECRET_ROOM_ID, 'notes'),
      where('roomCode', '==', SECRET_PASSCODE),
      limit(50),
    );

    const unsubNotes = onSnapshot(
      notesQuery,
      (snapshot) => {
        const sorted = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorRole: (data.authorRole === 'partner' ? 'partner' : 'khushi') as PartnerRole,
              text: typeof data.text === 'string' ? data.text : '',
              createdAtLabel: formatShortTime(data.createdAt),
              sortMs: getTimestampMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.sortMs - a.sortMs);

        allSortedNoteIdsRef.current = sorted.map((item) => item.id);

        // Always keep only the latest 15 chats visible
        setNotes(sorted.slice(0, 15).map(({ sortMs: _omit, ...rest }) => rest));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, notesPath);
      },
    );

    return () => {
      unsubRoom();
      unsubNotes();
    };
  }, [isUnlocked, authUid]);

  function triggerCelebration() {
    setCelebrationKey((k) => k + 1);
    playCelebrationChime();
  }

  async function ensureRoomReady(): Promise<string | null> {
    if (!isUnlocked) return null;
    try {
      const uid = await ensureAnonymousSession();
      const roomRef = doc(db, 'rooms', SECRET_ROOM_ID);
      if (!roomDocExists) {
        const existing = await getDoc(roomRef);
        if (!existing.exists()) {
          await setDoc(roomRef, {
            roomCode: SECRET_PASSCODE,
            letterAccepted: Boolean(acceptedDate),
            letterAcceptedAt: (acceptedDate || '').slice(0, 40),
            letterReply: replyNote.slice(0, 200),
            khushiMood: '',
            myMood: '',
            lastHeartbeatBy: '',
            updatedAt: serverTimestamp(),
          });
          setRoomDocExists(true);
        }
      }
      setSyncWarning(null);
      return uid;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setSyncWarning(
          'Enable "Anonymous" sign-in in Firebase Console → Authentication → Sign-in method so both devices sync live.',
        );
      } else {
        setSyncWarning('Working locally right now — cloud sync could not connect.');
      }
      return null;
    }
  }

  async function handleUnlockAttempt(code: string): Promise<boolean> {
    const normalized = code.trim().toLowerCase();
    if (normalized !== SECRET_PASSCODE) {
      return false;
    }
    setIsUnlocked(true);
    triggerCelebration();
    try {
      const uid = await ensureAnonymousSession();
      setAuthUid(uid);
      setSyncWarning(null);
    } catch (error) {
      const errCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (errCode === 'auth/operation-not-allowed' || errCode === 'auth/admin-restricted-operation') {
        setSyncWarning(
          'Unlocked! To sync across both phones, enable "Anonymous" in Firebase Console → Authentication → Sign-in method.',
        );
      }
    }
    return true;
  }

  async function handleSignAndCelebrate() {
    const formatted = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    setAcceptedDate(formatted);
    triggerCelebration();

    if (!isUnlocked) return;
    setIsSyncing(true);
    const roomPath = `rooms/${SECRET_ROOM_ID}`;
    try {
      const uid = await ensureRoomReady();
      if (!uid) return;
      await updateDoc(doc(db, 'rooms', SECRET_ROOM_ID), {
        letterAccepted: true,
        letterAcceptedAt: formatted.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, roomPath);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleSaveReply(nextNote: string) {
    const bounded = nextNote.trim().slice(0, 140);
    setReplyNote(bounded);

    if (!isUnlocked) return;
    setIsSyncing(true);
    const roomPath = `rooms/${SECRET_ROOM_ID}`;
    try {
      const uid = await ensureRoomReady();
      if (!uid) return;
      await updateDoc(doc(db, 'rooms', SECRET_ROOM_ID), {
        letterReply: bounded,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, roomPath);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleAddNote(text: string) {
    const bounded = text.trim().slice(0, 240);
    if (!bounded) return;

    const notesPath = `rooms/${SECRET_ROOM_ID}/notes`;
    try {
      const uid = await ensureRoomReady();
      if (!uid) {
        setNotes((prev) =>
          [
            {
              id: `local-${Date.now()}`,
              authorRole: activeRole,
              text: bounded,
              createdAtLabel: formatMessageTime(new Date()),
            },
            ...prev,
          ].slice(0, 15),
        );
        return;
      }

      // Delete any older messages beyond the 14 newest so adding 1 leaves max 15 in Firestore
      const idsToDelete = allSortedNoteIdsRef.current.slice(14);
      if (idsToDelete.length > 0) {
        void Promise.allSettled(
          idsToDelete.map((oldId) => deleteDoc(doc(db, 'rooms', SECRET_ROOM_ID, 'notes', oldId))),
        );
      }

      await addDoc(collection(db, 'rooms', SECRET_ROOM_ID, 'notes'), {
        authorRole: activeRole,
        text: bounded,
        roomCode: SECRET_PASSCODE,
        authorUid: uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, notesPath);
    }
  }

  async function handleDeleteNote(id: string) {
    if (id.startsWith('local-')) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      return;
    }
    const notePath = `rooms/${SECRET_ROOM_ID}/notes/${id}`;
    try {
      const uid = await ensureRoomReady();
      if (!uid) return;
      await deleteDoc(doc(db, 'rooms', SECRET_ROOM_ID, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, notePath);
    }
  }

  function handleJumpToUnlock() {
    setIsOpen(false);
    window.setTimeout(() => {
      document.getElementById('private-world')?.scrollIntoView({ behavior: 'smooth' });
    }, 320);
  }

  if (activeTour === 'park') {
    return (
      <ErrorBoundary>
        <RainyTourPage
          activeRole={activeRole}
          isUnlocked={isUnlocked}
          onChangeRole={setActiveRole}
          onEnsureRoomReady={ensureRoomReady}
          onBack={() => setActiveTour(null)}
        />
      </ErrorBoundary>
    );
  }

  if (activeTour === 'dinner') {
    return (
      <ErrorBoundary>
        <CandlelightDinnerPage
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onBack={() => setActiveTour(null)}
        />
      </ErrorBoundary>
    );
  }

  if (activeTour === 'volleyball') {
    return (
      <ErrorBoundary>
        <VolleyballPage
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onBack={() => setActiveTour(null)}
        />
      </ErrorBoundary>
    );
  }

  if (activeTour === 'home') {
    return (
      <ErrorBoundary>
        <HomeTourPage
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onBack={() => setActiveTour(null)}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <main className="min-h-screen bg-[#0B0A0F] bg-[radial-gradient(ellipse_at_top,#1B1520_0%,#0B0A0F_68%)] px-4 py-10 sm:px-6 sm:py-16 flex flex-col items-center justify-center">
        <CelebrationCanvas triggerKey={celebrationKey} />

        <AnimatePresence mode="wait">
          {!isOpen ? (
            <div key="front-stack" className="w-full flex flex-col items-center gap-10">
              <SealedEnvelope
                isAccepted={Boolean(acceptedDate)}
                onOpen={() => setIsOpen(true)}
              />
              <FeelingsCard />
              <PrivateWorld
                isUnlocked={isUnlocked}
                activeRole={activeRole}
                notes={notes}
                syncWarning={syncWarning}
                onUnlockAttempt={handleUnlockAttempt}
                onLock={() => setIsUnlocked(false)}
                onChangeRole={setActiveRole}
                onAddNote={(text) => void handleAddNote(text)}
                onDeleteNote={(id) => void handleDeleteNote(id)}
              />
              {isUnlocked && <TourSection onSelectDestination={setActiveTour} />}
            </div>
          ) : (
            <LetterSheet
              key="letter"
              isAccepted={Boolean(acceptedDate)}
              acceptedDate={acceptedDate}
              replyNote={replyNote}
              isUnlocked={isUnlocked}
              isSyncing={isSyncing}
              syncError={syncWarning}
              onJumpToUnlock={handleJumpToUnlock}
              onSignAndCelebrate={() => void handleSignAndCelebrate()}
              onReplayCelebration={triggerCelebration}
              onSaveReply={(note) => void handleSaveReply(note)}
              onFold={() => setIsOpen(false)}
            />
          )}
        </AnimatePresence>
      </main>
    </ErrorBoundary>
  );
}
