import { Routes } from '@angular/router';

export const routes: Routes = [
  // Ruta por defecto: redirige al login si no hay nada
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  // --- Rutas principales de la App ---
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then(m => m.HomePage)
  },
  {
    path: 'new-task',
    loadComponent: () => import('./new-task/new-task.page').then(m => m.NewTaskPage)
  },
  // ✅ RUTA DE DETALLE CON PARÁMETRO ID (CORREGIDO)
  {
    path: 'reminder/:id',
    loadComponent: () => import('./reminder-detail/reminder-detail.page').then(m => m.ReminderDetailPage)
  },
   // ✅ RUTAS NUEVAS (SIN DUPLICADOS)
  {
    path: 'calendar',
    loadComponent: () => import('./calendar/calendar.page').then(m => m.CalendarPage)
  },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings.page').then(m => m.SettingsPage)
  },

  // --- Rutas de Autenticación ---
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register.page').then(m => m.RegisterPage)
  },
  {
    path: 'forgot',
    loadComponent: () => import('./forgot/forgot.page').then(m => m.ForgotPage)
  },
];
