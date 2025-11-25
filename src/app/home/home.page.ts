import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonIcon,
  IonSearchbar, IonList, IonItem, IonCheckbox,
  IonFab, IonFabButton, IonSelect, IonSelectOption,
  CheckboxCustomEvent
} from '@ionic/angular/standalone';
import { FirebaseService, Reminder, Priority } from '../services/firebase.service';
import { NavController, ToastController } from '@ionic/angular';
import { toSignal } from '@angular/core/rxjs-interop';
import { TabsFooterComponent } from '../shared/tabs-footer/tabs-footer.component';

type StatusFilter = 'all' | 'done' | 'pending';
type CategoryFilter = 'all' | Priority;

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonIcon,
    IonSearchbar, IonList, IonItem, IonCheckbox,
    IonFab, IonFabButton, IonSelect, IonSelectOption,
    TabsFooterComponent
  ]
})
export class HomePage {
  private fb = inject(FirebaseService);
  private nav = inject(NavController);
  private toast = inject(ToastController);

  query = signal<string>('');
  status = signal<StatusFilter>('pending');
  category = signal<CategoryFilter>('all');
  busy = signal<{ [key: string]: boolean }>({});
  tab = signal<'list' | 'calendar' | 'settings'>('list');

  reminders = toSignal(this.fb.reminders$(), { initialValue: [] });

  filteredReminders = computed(() => {
    const reminders = this.reminders();
    const q = this.query().toLowerCase().trim();
    const st = this.status();
    const cat = this.category();

    return reminders
      .filter(r => {
        const matchesQuery = !q || r.title.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q);
        const matchesStatus = st === 'all' || (st === 'done' && !!r.done) || (st === 'pending' && !r.done);
        const matchesCategory = cat === 'all' || r.priority === cat;
        return matchesQuery && matchesStatus && matchesCategory;
      })
      .sort((a, b) => {
        if (a.priority === 'high' && b.priority !== 'high') return -1;
        if (a.priority !== 'high' && b.priority === 'high') return 1;
        return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      });
  });

  async toggleDone(r: Reminder, ev: CheckboxCustomEvent) {
    // ✅ muy importante: no navegar al detalle cuando tocan el check
    ev.stopPropagation();

    const checked = ev.detail.checked;
    const id = r.id!;
    if (this.busy()[id]) return;

    this.busy.update(b => ({ ...b, [id]: true }));
    try {
      await this.fb.setReminderDone(id, checked);
    } catch (e: any) {
      (await this.toast.create({
        message: e?.message || 'No se pudo actualizar',
        duration: 1800, position: 'top', color: 'danger'
      })).present();
    } finally {
      this.busy.update(b => ({ ...b, [id]: false }));
    }
  }

  openDetail(r: Reminder) {
    if (!r?.id) return;
    this.nav.navigateForward(['/reminder', r.id]);
  }

  goNewReminder() {
    this.nav.navigateForward('/new-task');
  }

  // Puedes dejar estos por si los usas en otro lado
  goList() {
    this.tab.set('list');
    this.nav.navigateRoot('/home', { animated: false });
  }
  goCalendar() {
    this.tab.set('calendar');
    this.nav.navigateForward('/calendar', { animated: false });
  }
  goSettings() {
    this.tab.set('settings');
    this.nav.navigateForward('/settings', { animated: false });
  }
}
