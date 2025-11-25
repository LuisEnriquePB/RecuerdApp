import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonFooter, IonToolbar, IonIcon } from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tabs-footer',
  standalone: true,
  imports: [CommonModule, IonFooter, IonToolbar, IonIcon],
  templateUrl: './tabs-footer.component.html',
  styleUrls: ['./tabs-footer.component.scss'],
})
export class TabsFooterComponent {
  private router = inject(Router);

  nav(path: string) {
    // Navegación sin animación para que se sienta como tabs
    this.router.navigate([path], { replaceUrl: path === '/home' });
  }

  isActive(path: string): boolean {
    // Marca activo si la URL actual empieza por el path
    return this.router.url.startsWith(path);
  }
}
