// Хмара (Firebase): вхід email + пароль і синхронізація даних між пристроями через Firestore.
// Модуль завантажується лише тоді, коли людина входить, тому без акаунта застосунок його не тягне.
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  collection, doc, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, writeBatch,
} from 'firebase/firestore';
import type { Data } from './data';
import { firebaseConfig } from './firebase-config';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), // офлайн-копія в IndexedDB
  ignoreUndefinedProperties: true,
});

export type CloudUser = { uid: string; email: string };
export const LISTS = ['expenses', 'inbox', 'subscriptions', 'shopping'] as const;
type Settings = Pick<Data, 'cards' | 'reminder' | 'reminderDays'>;
const settingsOf = (d: Data): Settings => ({ cards: d.cards, reminder: d.reminder, reminderDays: d.reminderDays });

export const watchUser = (cb: (u: CloudUser | null) => void) =>
  onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email ?? '' } : null));
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const signUp = (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
export const logOut = () => signOut(auth);

/**
 * Стежить за даними користувача: users/{uid} (налаштування) і підколекції зі списками.
 * onData(null) — у хмарі ще нічого немає (перший вхід), тоді сховище вивантажує туди дані з пристрою.
 */
export function watchData(uid: string, onData: (d: Data | null) => void) {
  const parts: Partial<Record<string, unknown>> = {};
  let empty = false;
  const emit = () => {
    if (empty) return onData(null);
    if (!('settings' in parts) || LISTS.some(l => !(l in parts))) return; // чекаємо всі частини
    onData({ ...(parts.settings as Settings), ...Object.fromEntries(LISTS.map(l => [l, parts[l]])) } as Data);
  };
  const stops = [
    onSnapshot(doc(db, 'users', uid), s => {
      // Порожній кеш офлайн — ще не відповідь «акаунт новий», чекаємо на сервер.
      if (!s.exists() && s.metadata.fromCache) return;
      empty = !s.exists();
      if (s.exists()) parts.settings = s.data();
      emit();
    }),
    ...LISTS.map(l => onSnapshot(collection(db, 'users', uid, l), s => {
      parts[l] = s.docs.map(d => d.data());
      emit();
    })),
  ];
  return () => stops.forEach(stop => stop());
}

/** Записує в хмару лише різницю між станами: нові/змінені документи й видалені. */
export async function push(uid: string, prev: Data | null, next: Data) {
  const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = [];
  if (!prev || JSON.stringify(settingsOf(prev)) !== JSON.stringify(settingsOf(next))) {
    ops.push(b => b.set(doc(db, 'users', uid), settingsOf(next)));
  }
  for (const l of LISTS) {
    const before = new Map<string, unknown>((prev?.[l] ?? []).map(x => [x.id, x]));
    const after = new Set<string>();
    for (const x of next[l]) {
      after.add(x.id);
      if (JSON.stringify(before.get(x.id)) !== JSON.stringify(x)) ops.push(b => b.set(doc(db, 'users', uid, l, x.id), x));
    }
    for (const id of before.keys()) if (!after.has(id)) ops.push(b => b.delete(doc(db, 'users', uid, l, id)));
  }
  // Пакет Firestore — до 500 операцій.
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    ops.slice(i, i + 400).forEach(op => op(batch));
    await batch.commit();
  }
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Неправильний email або пароль.',
  'auth/invalid-email': 'Перевірте адресу email.',
  'auth/email-already-in-use': 'Акаунт з таким email уже є — увійдіть.',
  'auth/weak-password': 'Пароль має містити щонайменше 6 символів.',
  'auth/missing-password': 'Введіть пароль.',
  'auth/too-many-requests': 'Забагато спроб. Спробуйте за кілька хвилин.',
  'auth/network-request-failed': 'Немає з’єднання з інтернетом.',
};
export const authMessage = (e: unknown) => MESSAGES[(e as { code?: string }).code ?? ''] ?? 'Не вдалося. Спробуйте ще раз.';
