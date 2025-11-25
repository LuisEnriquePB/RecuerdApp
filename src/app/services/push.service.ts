import { Injectable } from '@angular/core';
import { PushNotifications, Token } from '@capacitor/push-notifications';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc, arrayUnion, updateDoc } from 'firebase/firestore';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';

@Injectable({ providedIn: 'root' })
export class PushService {
  constructor(private auth: Auth, private db: Firestore) {}

  async init() {
    // 1) Solicita permiso (Android 13+)
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return;

    // 2) Registra en el sistema
    await PushNotifications.register();

    // 3) Nativo (solo Android/iOS): evento de token
    PushNotifications.addListener('registration', async (token: Token) => {
      await this.saveToken(token.value);
    });

    // 4) Web fallback (si corres en navegador con FCM web)
    //    En Android (Capacitor) no estorba.
    try {
      const messaging = getMessaging();
      const webToken = await getToken(messaging, {
        vapidKey: 'TU_VAPID_KEY_SI_USAS_WEB_PUSH' // opcional en móvil
      });
      if (webToken) await this.saveToken(webToken);
    } catch {}

    // 5) Mensajes en foreground (opcional, para depurar)
    onMessage(getMessaging(), (payload) => {
      console.log('[FCM] foreground message:', payload);
    });
  }

  private async saveToken(token: string) {
    const user = this.auth.currentUser;
    if (!user) return;

    // Guardamos lista de tokens por usuario (evita sobrescribir)
    const ref = doc(this.db, 'users', user.uid);
    try {
      await updateDoc(ref, { fcmTokens: arrayUnion(token) });
    } catch {
      await setDoc(ref, { fcmTokens: [token] }, { merge: true });
    }
  }
}
