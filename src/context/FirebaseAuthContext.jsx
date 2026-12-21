import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from '../modules/firebase';
import { upsertUserProfile } from '../modules/accessService';
import { fetchIsOrganizer } from '../modules/cloudTournamentService';

const FirebaseAuthContext = createContext(null);

export function FirebaseAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  // Organizer membership is stored in Firestore (organizers/{uid}) and is the
  // same allowlist the security rules enforce. The UI must never treat a plain
  // Firebase login as administrator access.
  //
  // `role` records the result for a specific uid + refresh nonce so a newly
  // signed-in account is never briefly treated as authorized or denied before
  // its allowlist lookup has finished.
  const [role, setRole] = useState({ uid: null, nonce: 0, isOrganizer: false, error: '' });
  const [roleNonce, setRoleNonce] = useState(0);

  useEffect(() => {
    if (!firebaseAuth) return undefined;

    return onAuthStateChanged(
      firebaseAuth,
      (nextUser) => {
        setUser(nextUser);
        setLoading(false);
        if (nextUser?.uid) {
          // Register the account in the sign-in directory (Access Control).
          // Fire-and-forget: a rules hiccup must never break authentication.
          upsertUserProfile(nextUser.uid, nextUser.email || '').catch(() => {});
        }
      },
      (error) => {
        console.error('Firebase authentication state failed', error);
        setUser(null);
        setLoading(false);
      }
    );
  }, []);

  const activeUid = user?.uid || null;
  const roleResolved = Boolean(activeUid) && role.uid === activeUid && role.nonce === roleNonce;
  const roleLoading = Boolean(isFirebaseConfigured && activeUid && !roleResolved);
  const isOrganizer = Boolean(isFirebaseConfigured && roleResolved && role.isOrganizer);
  const roleError = roleResolved ? role.error : '';

  useEffect(() => {
    if (!isFirebaseConfigured || !activeUid) return undefined;

    let cancelled = false;
    fetchIsOrganizer(activeUid)
      .then((result) => {
        if (cancelled) return;
        // null means the rules denied reading the organizer document (older
        // rule sets), which is treated as "not an organizer" for safety.
        setRole({
          uid: activeUid,
          nonce: roleNonce,
          isOrganizer: result === true,
          error:
            result === null
              ? 'Could not verify organizer access. Deploy the latest firestore.rules and sign in again.'
              : '',
        });
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Could not verify organizer access', error);
        setRole({
          uid: activeUid,
          nonce: roleNonce,
          isOrganizer: false,
          error: error.message || 'Could not verify organizer access.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeUid, roleNonce]);

  const refreshRole = useCallback(() => setRoleNonce((value) => value + 1), []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isFirebaseConfigured,
      isOrganizer,
      roleLoading,
      roleError,
      refreshRole,
      signIn: (email, password) => {
        if (!firebaseAuth) {
          throw new Error(
            'Firebase is not configured. Add the Firebase web app values to .env.local.'
          );
        }
        return signInWithEmailAndPassword(firebaseAuth, email, password);
      },
      signOut: () => {
        if (!firebaseAuth) {
          throw new Error('Firebase is not configured.');
        }
        return signOut(firebaseAuth);
      },
    }),
    [user, loading, isOrganizer, roleLoading, roleError, refreshRole]
  );

  return (
    <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error('useFirebaseAuth must be used within a FirebaseAuthProvider');
  }
  return context;
}
