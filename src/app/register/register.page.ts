import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  imports: [IonicModule, CommonModule, FormsModule],
})
export class RegisterPage {
  email = '';
  password = '';

  constructor(private router: Router) {}

  register() {
    if (this.email && this.password) {
      alert('Registro exitoso. Ahora inicia sesión.');
      this.router.navigate(['/login']);
    } else {
      alert('Por favor, completa todos los campos.');
    }
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}
