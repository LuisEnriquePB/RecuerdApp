// src/app/app.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { PushNotifications } from '@capacitor/push-notifications';
import { FirebaseService } from './services/firebase.service';
import { ThemeService } from './theme'; // 👈 1. IMPORTAR

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  private router = inject(Router);
  private fb = inject(FirebaseService);
  private themeService = inject(ThemeService); // 👈 2. INYECTAR

  async ngOnInit() {
    
    // ✅ Aplica tema guardado ANTES de cualquier navegación
    await this.themeService.init(); // 👈 3. INICIALIZAR TEMA

    // ✅ Mantener sesión: redirigir según estado de Auth
    this.fb.currentUser$.subscribe((u) => {
      if (u) {
        // Usuario ya autenticado (persistencia funciona)
        this.router.navigateByUrl('/home', { replaceUrl: true });
      } else {
        this.router.navigateByUrl('/login', { replaceUrl: true });
      }
    });

    // ------------------ NOTIFICACIONES (tu código) ------------------
    const permStatus = await PushNotifications.requestPermissions();
    if (permStatus.receive !== 'granted') {
      console.warn('[Push] Permiso denegado');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      console.log('[Push] Token FCM:', token.value);
      // TODO (opcional): guardar token en Firestore (users/{uid}/tokens)
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.error('[Push] Error de registro:', JSON.stringify(err));
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[Push] Notificación (foreground):', notification);
      // alert(`🔔 ${notification.title}\n${notification.body}`);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('[Push] Acción de notificación:', action);
      const route = action.notification?.data?.route as string | undefined;
      if (route) {
        this.router.navigateByUrl(route);
      } else {
        this.router.navigateByUrl('/home');
      }
    });
  }
}