// src/app/services/firebase.service.ts
import { Injectable, inject } from '@angular/core';
import {
  Auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  user,
  sendPasswordResetEmail,
} from '@angular/fire/auth';

// Persistencia explícita (Capacitor WebView)
import { indexedDBLocalPersistence, setPersistence } from 'firebase/auth';

import {
  Firestore,
  collection,
  addDoc,
  collectionData,
  doc,
  deleteDoc,
  updateDoc,
  serverTimestamp,
  setDoc,
  getDoc,
  writeBatch,
  query,
  orderBy,
  docData
} from '@angular/fire/firestore';

import { Observable, switchMap, of, tap, firstValueFrom } from 'rxjs';
import { filter, take } from 'rxjs/operators';

// --- Tipos de Datos ---
export type Priority = 'low' | 'high';

export interface Task {
  id?: string;
  title: string;
  description?: string;
  priority: Priority;
  startDate?: string;
  endDate?: string;
  done: boolean;
  createdAt?: any;
}

export interface Reminder {
  id?: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  priority: Priority;
  done?: boolean;
  createdAt?: any;
}

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

  public cacheReminders?: Reminder[];

  // Evita ráfagas
  private _autoCloseRunning = false;
  private _autoCloseLastRun = 0;

  constructor() {
    setPersistence(this.auth as any, indexedDBLocalPersistence)
      .then(() => console.log('[Auth] Persistencia: indexedDBLocalPersistence OK'))
      .catch((e) => console.warn('[Auth] Persistencia no pudo configurarse:', e?.message || e));
  }

  // --------- Helpers Auth ---------
  private async requireUid(): Promise<string> {
    if (this.auth.currentUser?.uid) return this.auth.currentUser.uid;
    const u = await firstValueFrom(
      user(this.auth).pipe(
        filter((usr): usr is NonNullable<typeof usr> => !!usr),
        take(1)
      )
    );
    return u.uid;
  }

  public async debugUid(): Promise<string | null> {
    try { return await this['requireUid'](); } catch { return null; }
  }

  // --------- Auth ---------
  async signUpWithProfile(email: string, password: string, name: string) {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    const uid = cred.user.uid;
    await setDoc(doc(this.firestore, `users/${uid}`), {
      email,
      name: name?.trim() || 'Sin nombre',
      createdAt: serverTimestamp(),
      seeded: false
    }, { merge: true });
    await this.ensureProfile();
    return cred;
  }

  signIn(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email.trim(), password.trim());
  }

  signOut() {
    return signOut(this.auth);
  }

  async sendPasswordReset(email: string) {
    const e = (email || '').trim();
    if (!e) throw new Error('Escribe un correo válido');
    return sendPasswordResetEmail(this.auth, e);
  }

  async resetPassword(email: string) {
    return this.sendPasswordReset(email);
  }

  currentUser$ = user(this.auth);

  // --------- Profile & Seed ---------
  async ensureProfile() {
    const uid = await this.requireUid().catch(() => null);
    if (!uid) return;

    const userRef = doc(this.firestore, `users/${uid}`);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        email: this.auth.currentUser?.email ?? '',
        name: 'Sin nombre',
        createdAt: serverTimestamp(),
        seeded: false,
      }, { merge: true });
    }
    const after = await getDoc(userRef);
    const seeded = !!after.data()?.['seeded'];
    if (!seeded) {
      await this.seedInitialTasks(uid);
      await updateDoc(userRef, { seeded: true });
    }
  }

  private async seedInitialTasks(uid: string) {
    const batch = writeBatch(this.firestore);
    const base = collection(this.firestore, `users/${uid}/tasks`);
    const now = serverTimestamp();
    const seed: Omit<Task, 'id'>[] = [
      { title: 'Bienvenido a RecuerdApp 👋', description: 'Esta es tu primera tarea de ejemplo.', priority: 'low', done: false, createdAt: now },
      { title: 'Agrega tu primera tarea usando el botón ➕', description: 'Puedes añadir título, descripción, fechas y prioridad.', priority: 'low', done: false, createdAt: now },
      { title: 'Marca una tarea como hecha ✅', description: 'Haz clic en el círculo para completarla.', priority: 'high', done: false, createdAt: now },
    ];
    seed.forEach(s => {
      const ref = doc(base);
      batch.set(ref, s);
    });
    await batch.commit();
  }

  // --------- Tasks ---------
  tasks$(): Observable<Task[]> {
    return this.currentUser$.pipe(
      switchMap(u => {
        if (!u) return of([]);
        const ref = collection(this.firestore, `users/${u.uid}/tasks`);
        const qref = query(ref, orderBy('createdAt', 'desc'));
        return collectionData(qref, { idField: 'id' }) as Observable<Task[]>;
      })
    );
  }

  async createTask(data: Omit<Task, 'id' | 'done' | 'createdAt'>) {
    const uid = await this.requireUid();
    const ref = collection(this.firestore, `users/${uid}/tasks`);
    const payload: Omit<Task, 'id'> = {
      ...data,
      title: (data.title || '').trim(),
      description: (data.description || '').trim(),
      priority: data.priority || 'low',
      done: false,
      createdAt: serverTimestamp()
    };
    return addDoc(ref, payload);
  }

  async updateTask(id: string, data: Partial<Omit<Task, 'id' | 'createdAt'>>) {
    const uid = await this.requireUid();
    const ref = doc(this.firestore, `users/${uid}/tasks/${id}`);
    return updateDoc(ref, data);
  }

  async toggleTask(id: string, done: boolean) {
    return this.updateTask(id, { done });
  }

  async deleteTask(id: string) {
    const uid = await this.requireUid();
    const ref = doc(this.firestore, `users/${uid}/tasks/${id}`);
    await deleteDoc(ref);
  }

  // --------- Reminders ---------
  reminders$(): Observable<Reminder[]> {
    return this.currentUser$.pipe(
      switchMap(u => {
        if (!u) return of([]);

        const uid = u.uid;
        const ref = collection(this.firestore, `users/${uid}/reminders`);
        const qref = query(ref, orderBy('startDate', 'asc'));

        return (collectionData(qref, { idField: 'id' }) as Observable<Reminder[]>).pipe(
          tap((list) => {
            this.cacheReminders = list;
            this._autoCloseExpiredReminders(uid, list)
              .catch(err => console.warn('[Reminders] Auto-close error:', err?.message || err));
          })
        );
      })
    );
  }

  async createReminder(rem: Omit<Reminder, 'id' | 'createdAt' | 'done'>) {
    const uid = await this.requireUid();
    const ref = collection(this.firestore, `users/${uid}/reminders`);
    await addDoc(ref, { ...rem, done: false, createdAt: serverTimestamp() });
  }

  async setReminderDone(id: string, done: boolean) {
    const uid = await this.requireUid();
    const ref = doc(this.firestore, `users/${uid}/reminders/${id}`);
    await updateDoc(ref, { done });
  }

  getReminder(id: string): Observable<Reminder> {
    return this.currentUser$.pipe(
      switchMap(u => {
        if (!u) return of(null as any);
        const ref = doc(this.firestore, `users/${u.uid}/reminders/${id}`);
        return docData(ref, { idField: 'id' }) as Observable<Reminder>;
      }),
      filter(Boolean)
    );
  }

  async updateReminder(id: string, data: Partial<Omit<Reminder, 'id' | 'createdAt'>>) {
    const uid = await this.requireUid();
    const ref = doc(this.firestore, `users/${uid}/reminders/${id}`);
    await updateDoc(ref, data);
  }

  async deleteReminder(id: string) {
    const uid = await this.requireUid();
    const ref = doc(this.firestore, `users/${uid}/reminders/${id}`);
    await deleteDoc(ref);
  }

  // --------- AUTO-CIERRE (día siguiente a endDate) ---------

  /**
   * Calcula el inicio del **día siguiente** (00:00 local) tomando
   * **sólo la parte de fecha** `YYYY-MM-DD` del endDate (ignorando hora/Z).
   *
   * Ejemplos:
   * - '2025-10-27' → umbral = 2025-10-28 00:00:00 local
   * - '2025-10-27T00:00:00.000Z' → toma '2025-10-27' → umbral = 2025-10-28 00:00 local
   * - '2025-10-27T15:30:00-05:00' → toma '2025-10-27' → umbral = 2025-10-28 00:00 local
   */
  private endNextDayMillis(endStr: string): number {
    if (!endStr) return 0;

    // 1) Quedarnos con la parte de fecha pura
    const datePart = (endStr.includes('T') ? endStr.slice(0, 10) : endStr) || '';
    // Validación rápida YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return 0;

    const [yStr, mStr, dStr] = datePart.split('-');
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    const d = parseInt(dStr, 10);

    if (isNaN(y) || isNaN(m) || isNaN(d)) return 0;

    // 2) Inicio del día siguiente en LOCAL TIME
    const nextDayStart = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
    return nextDayStart.getTime();
  }

  /**
   * Marca como done=true los recordatorios cuyo "inicio del día siguiente a endDate"
   * ya pasó y aún no están done. Usa writeBatch. Con cooldown de 5s.
   */
  private async _autoCloseExpiredReminders(uid: string, list: Reminder[]) {
    const nowMs = Date.now();

    if (this._autoCloseRunning) return;
    if (nowMs - this._autoCloseLastRun < 5000) return;

    const candidates = (list || []).filter(r => {
      if (!r?.id) return false;
      if (r.done) return false;
      const threshold = this.endNextDayMillis(r.endDate);
      return threshold > 0 && nowMs >= threshold; // ✅ sólo a partir del DÍA SIGUIENTE
    });

    this._autoCloseLastRun = nowMs; // marcamos pasada la evaluación (con o sin trabajo)

    if (candidates.length === 0) return;

    this._autoCloseRunning = true;
    try {
      const batch = writeBatch(this.firestore);
      for (const r of candidates) {
        const ref = doc(this.firestore, `users/${uid}/reminders/${r.id}`);
        batch.update(ref, { done: true });
      }
      await batch.commit();
      console.log(`[Reminders] Auto-cerrados (día siguiente): ${candidates.length}`);
    } finally {
      this._autoCloseRunning = false;
    }
  }
}
