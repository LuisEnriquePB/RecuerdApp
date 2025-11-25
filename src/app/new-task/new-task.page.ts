// src/app/new-task/new-task.page.ts
import { Component, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TabsFooterComponent } from '../shared/tabs-footer/tabs-footer.component';

import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonInput, IonTextarea, IonButton, IonIcon,
  IonDatetime, IonButtons
} from '@ionic/angular/standalone';

import { NavController } from '@ionic/angular';
import { FirebaseService, Priority } from '../services/firebase.service';

// 👇 ADD: Notificaciones locales (no requiere Cloud Functions)
import { LocalNotifications } from '@capacitor/local-notifications';

@Component({
  selector: 'app-new-task',
  templateUrl: './new-task.page.html',
  styleUrls: ['./new-task.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonInput, IonTextarea, IonButton, IonIcon,
    IonDatetime, IonButtons, TabsFooterComponent 
  ],
})
export class NewTaskPage {
  // Modelo del formulario
  title = '';
  description = '';
  startDate?: string;  // ISO
  endDate?: string;    // ISO
  priority: Priority = 'low';

  private saving = false;

  constructor(
    private fb: FirebaseService,
    private nav: NavController,
    private zone: NgZone
  ) {}

  // Botón Guardar
  async onSaveClick() {
    alert("✅ Botón presionado: Verificando");
    this.saveTask();
  }

  setPriority(p: Priority) {
    this.priority = p;
  }

  async saveTask() {
    if (this.saving) { 
      alert("⏳ Ya estoy guardando, espera..."); 
      return; 
    }

    const title = (this.title || '').trim();

    // Validaciones
    if (!title) { alert("⚠️ Falta el título"); return; }
    if (!this.startDate) { alert("⚠️ Falta seleccionar fecha de inicio"); return; }
    if (!this.endDate) { alert("⚠️ Falta seleccionar fecha de fin"); return; }
    if (new Date(this.endDate) < new Date(this.startDate)) {
      alert("⚠️ La fecha de fin no puede ser anterior a la de inicio");
      return;
    }

    this.saving = true;
    alert("📤 Guardando recordatorio...");

    try {
      await new Promise<void>((resolve, reject) => {
        this.zone.run(async () => {
          try {
            await this.fb.createReminder({
              title,
              description: (this.description || '').trim(),
              priority: this.priority,
              startDate: this.startDate!,
              endDate: this.endDate!
            });

            // 👇 ADD: Notificación local al crear
            try {
              const perm = await LocalNotifications.requestPermissions();
              if (perm.display === 'granted') {
                await LocalNotifications.schedule({
                  notifications: [
                    {
                      id: Date.now() % 100000, // id simple
                      title: 'Recordatorio creado',
                      body: `${title} — Prioridad ${this.priority === 'high' ? 'Alta' : 'Baja'}`,
                      schedule: { at: new Date(Date.now() + 1000) }, // en 1 segundo
                      smallIcon: 'ic_launcher', // usa el launcher por defecto
                      extra: { route: '/home' }
                    }
                  ]
                });
              }
            } catch (e) {
              console.warn('[LocalNotifications] No se pudo programar la notificación:', e);
            }
            // 👆 FIN ADD

            alert("🎉 Recordatorio creado correctamente. Volviendo al menú.");
            this.resetForm();
            this.nav.navigateBack('/home');
            resolve();
          } catch (err: any) {
            alert("❌ Error al guardar: " + (err?.message || String(err)));
            reject(err);
          }
        });
      });

    } finally {
      this.saving = false;
    }
  }

  private resetForm() {
    this.title = '';
    this.description = '';
    this.startDate = undefined;
    this.endDate = undefined;
    this.priority = 'low';
  }
}
