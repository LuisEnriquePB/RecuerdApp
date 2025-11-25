import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
  IonCheckbox // <- AÑADIDO
} from '@ionic/angular/standalone'; // <- IonFooter quitado de aquí
import { NavController } from '@ionic/angular';
import { FirebaseService, Reminder } from '../services/firebase.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { TabsFooterComponent } from '../shared/tabs-footer/tabs-footer.component';

type DayCell = {
  date: Date;
  inMonth: boolean;
  day: number;
  colStart?: number; // sólo para el día 1
  isToday: boolean;
  selected: boolean;
  dots: { start?: boolean; end?: boolean; singleEnd?: boolean };
};

@Component({
  selector: 'app-calendar',
  standalone: true,
  templateUrl: './calendar.page.html',
  styleUrls: ['./calendar.page.scss'],
  imports: [
    CommonModule, FormsModule, DatePipe,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButtons, IonButton, IonIcon,
    IonCheckbox,TabsFooterComponent  // <- AÑADIDO AQUÍ
    // <- IonFooter quitado de aquí
  ]
})
export class CalendarPage {
  private fb = inject(FirebaseService);
  private nav = inject(NavController);

  // --- Datos
  reminders = toSignal(this.fb.reminders$(), { initialValue: [] as Reminder[] });

  // --- Estado de la vista
  today = new Date();
  viewYear = signal<number>(this.today.getFullYear());
  viewMonth = signal<number>(this.today.getMonth()); // 0-11
  selectedDate = signal<Date>(new Date(
    this.today.getFullYear(), this.today.getMonth(), this.today.getDate()
  ));

  // Tareas seleccionadas (para mostrar 2 puntos inicio/fin)
  selectedIds = signal<Set<string>>(new Set());

  // ===== Helpers de fechas =====
  private key(d: string | Date): string {
    const date = typeof d === 'string' ? new Date(d) : d;
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  }
  private sameDay(a: string | Date, b: string | Date): boolean {
    return this.key(a) === this.key(b);
  }
  private daysInMonth(y: number, m: number) {
    return new Date(y, m + 1, 0).getDate();
  }

  // ===== Navegación del mes =====
  prevMonth() {
    const m = this.viewMonth();
    const y = this.viewYear();
    if (m === 0) { this.viewMonth.set(11); this.viewYear.set(y - 1); }
    else { this.viewMonth.set(m - 1); }
  }
  nextMonth() {
    const m = this.viewMonth();
    const y = this.viewYear();
    if (m === 11) { this.viewMonth.set(0); this.viewYear.set(y + 1); }
    else { this.viewMonth.set(m + 1); }
  }

  monthLabel = computed(() =>
    new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' })
      .format(new Date(this.viewYear(), this.viewMonth(), 1))
  );

  // ===== Celdas del calendario =====
  monthDays = computed<DayCell[]>(() => {
    const y = this.viewYear();
    const m = this.viewMonth();
    const first = new Date(y, m, 1);
    const firstWeekday = first.getDay(); // 0-dom ... 6-sab
    const total = this.daysInMonth(y, m);

    const list: DayCell[] = [];
    const rems = this.reminders();
    const selected = this.selectedIds();

    // Mapear puntos por día
    const showSelected = selected.size > 0;

    // Crear celdas del mes actual
    for (let i = 1; i <= total; i++) {
      const date = new Date(y, m, i);
      const cell: DayCell = {
        date,
        inMonth: true,
        day: i,
        isToday: this.sameDay(date, this.today),
        selected: this.sameDay(date, this.selectedDate()),
        dots: {}
      };
      if (i === 1) cell.colStart = firstWeekday + 1; // para grid-column-start
      // puntos
      if (showSelected) {
        // mostrar start y end de las tareas seleccionadas
        let markStart = false, markEnd = false;
        for (const r of rems) {
          if (!r.id || !selected.has(r.id)) continue;
          if (this.sameDay(r.startDate, date)) markStart = true;
          if (this.sameDay(r.endDate, date)) markEnd = true;
          if (markStart && markEnd) break;
        }
        cell.dots = { start: markStart, end: markEnd };
      } else {
        // sin selección: mostrar punto SOLO en el fin de todas las tareas
        let end = false;
        for (const r of rems) {
          if (this.sameDay(r.endDate, date)) { end = true; break; }
        }
        cell.dots = { singleEnd: end };
      }
      list.push(cell);
    }
    return list;
  });

  // ===== Tareas del día (intersección con selectedDate) =====
  dayTasks = computed(() => {
    const rems = this.reminders();
    const d = this.selectedDate();
    return rems
      .filter(r => new Date(r.startDate) <= d && d <= new Date(r.endDate))
      .sort((a, b) => (a.priority === 'high' ? -1 : 1) - (b.priority === 'high' ? -1 : 1));
  });

  // ===== UI Actions =====
  selectDay(cell: DayCell) {
    this.selectedDate.set(cell.date);
  }

  toggleTaskSelection(r: Reminder, checked: boolean) {
    const set = new Set(this.selectedIds());
    if (checked) set.add(r.id!);
    else set.delete(r.id!);
    this.selectedIds.set(set);
  }

  isSelected(r: Reminder) {
    return this.selectedIds().has(r.id!);
  }

  goNew() {
    this.nav.navigateForward('/new-task');
  }
}