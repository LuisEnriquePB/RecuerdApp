import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
  IonToggle, IonModal, IonDatetime, IonAlert
} from '@ionic/angular/standalone';
import { ActionSheetController, ToastController, NavController } from '@ionic/angular';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { TabsFooterComponent } from '../shared/tabs-footer/tabs-footer.component';
import { FirebaseService } from '../services/firebase.service';
import { ThemeService, Theme } from '../theme'; // ⬅️ IMPORTA DESDE theme.ts

type NotifStyle = 'alert' | 'silent' | 'banner';
type Lang = 'en' | 'es';

const PREF_KEYS = {
  NOTIFS_ENABLED: 'settings.notifications.enabled',
  NOTIF_TIME: 'settings.notifications.defaultTime', // HH:mm
  NOTIF_STYLE: 'settings.notifications.style',
  THEME: 'settings.app.theme',
  LANG: 'settings.app.lang',
};

@Component({
  selector: 'app-settings',
  standalone: true,
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
    IonToggle, IonModal, IonDatetime, IonAlert,
    TabsFooterComponent
  ]
})
export class SettingsPage implements OnInit {
  private toast = inject(ToastController);
  private sheet = inject(ActionSheetController);
  private nav = inject(NavController);
  private fb = inject(FirebaseService);
  private themeSvc = inject(ThemeService); // ⬅️ Servicio de tema

  // ===== STATE (Signals) =====
  notificationsEnabled = signal<boolean>(false);
  defaultTime = signal<string>('09:00'); // HH:mm
  notifStyle = signal<NotifStyle>('alert');

  theme = signal<Theme>('light');
  language = signal<Lang>('en');

  // Modales
  timeModalOpen = signal<boolean>(false);
  isLangAlertOpen = signal<boolean>(false);

  async ngOnInit() { await this.loadPrefs(); }

  // ====== Load/Save ======
  private async loadPrefs() {
    const [p1, p2, p3, p4, p5] = await Promise.all([
      Preferences.get({ key: PREF_KEYS.NOTIFS_ENABLED }),
      Preferences.get({ key: PREF_KEYS.NOTIF_TIME }),
      Preferences.get({ key: PREF_KEYS.NOTIF_STYLE }),
      Preferences.get({ key: PREF_KEYS.THEME }),
      Preferences.get({ key: PREF_KEYS.LANG }),
    ]);

    this.notificationsEnabled.set(p1.value === 'true');
    this.defaultTime.set(p2.value || '09:00');
    this.notifStyle.set((p3.value as NotifStyle) || 'alert');
    this.theme.set((p4.value as Theme) || 'light');
    this.language.set((p5.value as Lang) || 'en');

    // 👇 Ya no aplicamos tema aquí; lo aplica ThemeService al arrancar (AppComponent) o cuando el usuario cambia.
  }

  private async setPref(key: string, value: string) {
    await Preferences.set({ key, value });
  }

  // ====== Notifications Toggle ======
  async onToggleNotifications(ev: CustomEvent) {
    const enabled = (ev.detail as any).checked as boolean;

    if (enabled) {
      try {
        const perm = await LocalNotifications.requestPermissions();
        const granted = perm?.display === 'granted';

        if (!granted) {
          this.notificationsEnabled.set(false);
          await this.setPref(PREF_KEYS.NOTIFS_ENABLED, 'false');
          return this.show('Permiso de notificaciones denegado.');
        }

        this.notificationsEnabled.set(true);
        await this.setPref(PREF_KEYS.NOTIFS_ENABLED, 'true');
        this.show('Notificaciones habilitadas ✅');
      } catch {
        this.notificationsEnabled.set(false);
        await this.setPref(PREF_KEYS.NOTIFS_ENABLED, 'false');
        this.show('No se pudo solicitar el permiso de notificaciones.');
      }
    } else {
      this.notificationsEnabled.set(false);
      await this.setPref(PREF_KEYS.NOTIFS_ENABLED, 'false');
      this.show('Notificaciones deshabilitadas.');
    }
  }

  // ====== Default Time ======
  openTimeModal() { this.timeModalOpen.set(true); }
  closeTimeModal() { this.timeModalOpen.set(false); }

  onTimeChange(ev: CustomEvent) {
    const v = (ev.detail as any)?.value as string | null;
    const time = v || '09:00';
    this.defaultTime.set(time);
  }

  async saveTime() {
    await this.setPref(PREF_KEYS.NOTIF_TIME, this.defaultTime());
    this.closeTimeModal();
    this.show(`Hora por defecto: ${this.defaultTime()}`);
  }

  // ====== Notification Style ======
  async changeNotifStyle() {
    const as = await this.sheet.create({
      header: 'Notification Style',
      buttons: [
        { text: 'Alert', handler: () => this.setStyle('alert') },
        { text: 'Banner', handler: () => this.setStyle('banner') },
        { text: 'Silent', handler: () => this.setStyle('silent') },
        { text: 'Cancelar', role: 'cancel' }
      ]
    });
    await as.present();
  }

  private async setStyle(style: NotifStyle) {
    this.notifStyle.set(style);
    await this.setPref(PREF_KEYS.NOTIF_STYLE, style);
  }

  // ====== Theme ======
  async changeTheme() {
    const as = await this.sheet.create({
      header: 'Theme',
      buttons: [
        { text: 'Light', handler: () => this.setTheme('light') },
        { text: 'Dark', handler: () => this.setTheme('dark') },
        { text: 'System', handler: () => this.setTheme('system') },
        { text: 'Cancelar', role: 'cancel' }
      ]
    });
    await as.present();
  }

  private async setTheme(t: Theme) {
    this.theme.set(t);
    await this.themeSvc.setTheme(t);          // ✅ aplica + persiste en ThemeService (src/app/theme.ts)
    await this.setPref(PREF_KEYS.THEME, t);    // opcional: tener reflejo en Preferences
    this.show(`Tema: ${t === 'system' ? 'System' : t === 'dark' ? 'Dark' : 'Light'}`);
  }

  // ====== Language ======
  async openLang() { this.isLangAlertOpen.set(true); }
  async onLangAlertDidDismiss() { /* noop */ }
  async langSelected(ev: CustomEvent) {
    const lang = (ev.detail as any).data?.values?.language as Lang | undefined;
    if (!lang) return;
    this.language.set(lang);
    await this.setPref(PREF_KEYS.LANG, lang);
    this.show(`Idioma: ${lang === 'es' ? 'Español' : 'English'}`);
  }

  // ====== Logout ======
  async logout() {
    const as = await this.sheet.create({
      header: 'Cerrar sesión',
      subHeader: '¿Seguro que quieres salir de tu cuenta?',
      buttons: [
        {
          text: 'Cerrar sesión',
          role: 'destructive',
          handler: async () => {
            try {
              await this.fb.signOut();
              await Preferences.clear(); // si no quieres borrar preferencias, comenta esta línea
              this.show('Has cerrado sesión.');
              this.nav.navigateRoot('/login', { animated: true });
            } catch (e: any) {
              this.show(e?.message || 'No se pudo cerrar sesión.');
            }
          }
        },
        { text: 'Cancelar', role: 'cancel' }
      ]
    });
    await as.present();
  }

  // ====== Util ======
  private async show(message: string) {
    const t = await this.toast.create({ message, duration: 2000, position: 'top' });
    await t.present();
  }
}
