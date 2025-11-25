import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';

import { environment } from './environments/environment';

// ⬇️ Ionicons: usar SVG embebido para evitar <base> / URL
import { addIcons } from 'ionicons';
import {
  // ya los tenías:
  settingsOutline,
  listOutline,
  calendarOutline,
  addOutline,
  chevronBackOutline,
  searchOutline,
  logOutOutline,
  // ⬇️ añadidos para overlays y botones:
  checkmarkOutline,
  closeOutline,
  arrowDownOutline,
  arrowUpOutline,
  pencilOutline,
  trashOutline,
} from 'ionicons/icons';

// Logs Firestore en dev
import { setLogLevel } from 'firebase/firestore';

// ✅ Registrar TODOS los iconos que usas por nombre kebab-case
addIcons({
  'settings-outline': settingsOutline,
  'list-outline': listOutline,
  'calendar-outline': calendarOutline,
  'add-outline': addOutline,
  'chevron-back-outline': chevronBackOutline,
  'search-outline': searchOutline,
  'log-out-outline': logOutOutline,

  // nuevos (evita fetch por URL en WebView)
  'checkmark-outline': checkmarkOutline,
  'close-outline': closeOutline,
  'arrow-down-outline': arrowDownOutline,
  'arrow-up-outline': arrowUpOutline,
  'pencil-outline': pencilOutline,
  'trash-outline': trashOutline,
});

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules)),

    // 🔥 Firebase
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    provideFirestore(() => getFirestore()),
  ],
});

// ✅ Logs extra de Firestore solo en dev
if (!environment.production) {
  setLogLevel('debug');
}
