// src/app/theme.ts
import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export type Theme = 'light' | 'dark' | 'system';
const THEME_KEY = 'settings.app.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private mediaQuery: MediaQueryList | null = null;
  private mediaListener: ((e: MediaQueryListEvent) => void) | null = null;

  async init() {
    const pref = await Preferences.get({ key: THEME_KEY });
    const saved = (pref.value as Theme) || 'light';
    await this.applyTheme(saved);
  }

  async setTheme(t: Theme) {
    await Preferences.set({ key: THEME_KEY, value: t });
    await this.applyTheme(t);
  }

  async getTheme(): Promise<Theme> {
    const pref = await Preferences.get({ key: THEME_KEY });
    return (pref.value as Theme) || 'light';
  }

  private async applyTheme(t: Theme) {
    this.detachSystemListener();
    const root = document.documentElement; // <html>

    if (t === 'dark') {
      root.setAttribute('data-theme', 'dark');
      await this.setStatusBar('#1e1e1e', 'dark');
      return;
    }

    if (t === 'light') {
      root.setAttribute('data-theme', 'light');
      await this.setStatusBar('#ffffff', 'light');
      return;
    }

    // system
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const isDark = this.mediaQuery.matches;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    await this.setStatusBar(isDark ? '#1e1e1e' : '#ffffff', isDark ? 'dark' : 'light');

    this.mediaListener = async (e: MediaQueryListEvent) => {
      const mode = e.matches ? 'dark' : 'light';
      root.setAttribute('data-theme', mode);
      await this.setStatusBar(mode === 'dark' ? '#1e1e1e' : '#ffffff', mode);
    };
    this.mediaQuery.addEventListener?.('change', this.mediaListener);
  }

  private detachSystemListener() {
    if (this.mediaQuery && this.mediaListener) {
      this.mediaQuery.removeEventListener?.('change', this.mediaListener);
    }
    this.mediaQuery = null;
    this.mediaListener = null;
  }

  /** Ajusta StatusBar nativa en Android/iOS; en web no hace nada */
  private async setStatusBar(colorHex: string, mode: 'light' | 'dark') {
    try {
      if (Capacitor.isNativePlatform()) {
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.setBackgroundColor({ color: colorHex });
        await StatusBar.setStyle({ style: mode === 'dark' ? Style.Dark : Style.Light });
      }
    } catch {
      // Ignorar en web o si el plugin no está disponible
    }
  }
}
