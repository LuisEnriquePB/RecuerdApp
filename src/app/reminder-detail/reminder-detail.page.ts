import { Component, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TabsFooterComponent } from '../shared/tabs-footer/tabs-footer.component';

import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonItem, IonLabel, IonModal, IonInput, IonTextarea,
  IonDatetime, IonDatetimeButton, IonRadioGroup, IonRadio, IonButton, IonIcon
} from '@ionic/angular/standalone';
import { ActivatedRoute } from '@angular/router';
import { NavController, AlertController, ToastController } from '@ionic/angular';
import { FirebaseService, Priority } from '../services/firebase.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-reminder-detail',
  standalone: true,
  templateUrl: './reminder-detail.page.html',
  styleUrls: ['./reminder-detail.page.scss'],
  imports: [
    CommonModule, FormsModule, DatePipe,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
    IonItem, IonLabel, IonModal, IonInput, IonTextarea,
    IonDatetime, IonDatetimeButton, IonRadioGroup, IonRadio, IonButton, IonIcon , TabsFooterComponent 
  ],
})
export class ReminderDetailPage {
  // Servicios
  private route = inject(ActivatedRoute);
  private fb = inject(FirebaseService);
  private nav = inject(NavController);
  private alertCtrl = inject(AlertController);
  private toast = inject(ToastController);

  // Recordatorio (reactivo)
  private reminderId = this.route.snapshot.paramMap.get('id')!;
  reminder = toSignal(this.fb.getReminder(this.reminderId));

  // Estado
  isEditMode = false;
  isBusy = false;

  // Modelo de edición
  eTitle = '';
  eDescription = '';
  eStartDate?: string;
  eEndDate?: string;
  ePriority: Priority = 'low';

  /** Abre el modal de edición cargando el recordatorio actual */
  enterEditMode() {
    const r = this.reminder();
    if (!r) return;

    this.eTitle = r.title;
    this.eDescription = r.description ?? '';
    this.eStartDate = r.startDate;
    this.eEndDate = r.endDate;
    this.ePriority = r.priority;
    this.isEditMode = true;
  }

  /** Guarda cambios en Firestore */
  async saveChanges() {
    if (!this.eTitle.trim()) {
      return this.quickToast('El título es obligatorio.');
    }
    if (!this.eStartDate || !this.eEndDate) {
      return this.quickToast('Las fechas son obligatorias.');
    }
    if (new Date(this.eEndDate) < new Date(this.eStartDate)) {
      return this.quickToast('La fecha de fin no puede ser anterior a la de inicio.');
    }

    this.isBusy = true;
    try {
      await this.fb.updateReminder(this.reminderId, {
        title: this.eTitle.trim(),
        description: (this.eDescription || '').trim(),
        startDate: this.eStartDate,
        endDate: this.eEndDate,
        priority: this.ePriority
      });
      this.isEditMode = false;
      this.quickToast('Recordatorio actualizado ✅');
    } catch (e: any) {
      console.error(e);
      this.quickToast(e?.message || 'No se pudo actualizar.');
    } finally {
      this.isBusy = false;
    }
  }

  /** Confirmación y borrado */
  async confirmDelete() {
    const alert = await this.alertCtrl.create({
      header: 'Confirmar eliminación',
      message: '¿Estás seguro? Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => this.deleteReminder() },
      ],
    });
    await alert.present();
  }

  private async deleteReminder() {
    this.isBusy = true;
    try {
      await this.fb.deleteReminder(this.reminderId);
      this.quickToast('Recordatorio eliminado.');
      this.nav.navigateBack('/home');
    } catch (e: any) {
      console.error(e);
      this.quickToast(e?.message || 'No se pudo eliminar.');
    } finally {
      this.isBusy = false;
    }
  }

  private async quickToast(message: string) {
    const t = await this.toast.create({ message, duration: 2000, position: 'top', color: 'dark' });
    t.present();
  }
}
