/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { SealedEnvelope } from './components/SealedEnvelope';
import { LetterSheet } from './components/LetterSheet';
import { FeelingsCard } from './components/FeelingsCard';
import { CelebrationCanvas } from './components/CelebrationCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { playCelebrationChime } from './utils/soundChime';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  KEEPSAKE_DOC_ID,
  OperationType,
} from './firebase';

const ACCEPT_KEY = 'khushi_letter_accepted_2026';
const REPLY_KEY = 'khushi_letter_reply_2026';

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (code === 'auth/unauthorized-domain') {
    return `Add "${host}" to Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Google provider in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during Google sign-in. Please check your connection.';
  }
  if (code) {
    return `Google sign-in failed (${code}).`;
  }
  return 'Could not complete Google sign-in on this browser.';
}

export default function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudDocExists, setCloudDocExists] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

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

  // Subscribe to Firebase Auth state & handle any redirect fallback result
  useEffect(() => {
    void getRedirectResult(auth).catch((error) => {
      setSyncError(formatAuthError(error));
    });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to shared keepsake document once authenticated
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const keepsakePath = `keepsakes/${KEEPSAKE_DOC_ID}`;
    const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setCloudDocExists(true);
          const data = snapshot.data();
          const remoteAccepted = Boolean(data.accepted);
          const remoteAcceptedAt =
            typeof data.acceptedAt === 'string' && data.acceptedAt ? data.acceptedAt : null;
          const remoteReply = typeof data.replyNote === 'string' ? data.replyNote : '';

          setAcceptedDate(remoteAccepted ? remoteAcceptedAt || '12 Dec 2026' : null);
          setReplyNote(remoteReply);
        } else {
          setCloudDocExists(false);
        }
      },
      (error) => {
        setSyncError('Unable to read synced keepsake right now.');
        handleFirestoreError(error, OperationType.GET, keepsakePath);
      },
    );

    return unsubscribe;
  }, [authReady, user]);

  // Mirror state locally for instant zero-latency rendering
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

  function triggerCelebration() {
    setCelebrationKey((k) => k + 1);
    playCelebrationChime();
  }

  async function ensureSignedIn(): Promise<User | null> {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      return auth.currentUser;
    }
    setSyncError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectError) {
          setSyncError(formatAuthError(redirectError));
          return null;
        }
      }
      setSyncError(formatAuthError(error));
      return null;
    }
  }

  async function handleConnectSync(): Promise<boolean> {
    const signedInUser = await ensureSignedIn();
    return Boolean(signedInUser);
  }

  async function handleSignAndCelebrate() {
    const formatted = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    setAcceptedDate(formatted);
    triggerCelebration();

    const activeUser = await ensureSignedIn();
    if (!activeUser) return;

    setIsSyncing(true);
    setSyncError(null);
    const keepsakePath = `keepsakes/${KEEPSAKE_DOC_ID}`;
    const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);

    try {
      if (!cloudDocExists) {
        await setDoc(docRef, {
          accepted: true,
          acceptedAt: formatted.slice(0, 40),
          replyNote: replyNote.slice(0, 200),
          updatedByUid: activeUser.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, {
          accepted: true,
          acceptedAt: formatted.slice(0, 40),
          updatedByUid: activeUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setSyncError('Signed locally, but cloud sync failed. Please try again.');
      handleFirestoreError(error, OperationType.WRITE, keepsakePath);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleSaveReply(nextNote: string) {
    const boundedNote = nextNote.trim().slice(0, 140);
    setReplyNote(boundedNote);

    const activeUser = await ensureSignedIn();
    if (!activeUser) return;

    setIsSyncing(true);
    setSyncError(null);
    const keepsakePath = `keepsakes/${KEEPSAKE_DOC_ID}`;
    const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);

    try {
      if (!cloudDocExists) {
        await setDoc(docRef, {
          accepted: Boolean(acceptedDate),
          acceptedAt: (acceptedDate || '').slice(0, 40),
          replyNote: boundedNote,
          updatedByUid: activeUser.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, {
          replyNote: boundedNote,
          updatedByUid: activeUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setSyncError('Note saved locally, but cloud sync failed. Please try again.');
      handleFirestoreError(error, OperationType.WRITE, keepsakePath);
    } finally {
      setIsSyncing(false);
    }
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
            </div>
          ) : (
            <LetterSheet
              key="letter"
              isAccepted={Boolean(acceptedDate)}
              acceptedDate={acceptedDate}
              replyNote={replyNote}
              userEmail={user?.email ?? null}
              isSyncing={isSyncing}
              syncError={syncError}
              onConnectSync={handleConnectSync}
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
