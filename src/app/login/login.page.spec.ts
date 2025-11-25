import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonInput,
  IonButton,
} from '@ionic/angular/standalone';
import { NavController, ToastController } from '@ionic/angular';
import { FirebaseService } from '../services/firebase.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  // Sólo importamos lo que realmente usa el template
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
  ],
})
export class LoginPage {
  email = '';
  password = '';

  constructor(
    private navCtrl: NavController,
    private toast: ToastController,
    private fb: FirebaseService
  ) {}

  async login() {
    try {
      await this.fb.signIn(this.email.trim(), this.password);
      this.navCtrl.navigateRoot('/home');
    } catch (e: any) {
      this.showToast(e?.message || 'Login failed');
    }
  }

  goToRegister() {
    this.navCtrl.navigateForward('/register');
  }

  // <--- Este método faltaba
  async forgotPassword() {
    // Si luego quieres implementarlo con sendPasswordResetEmail,
    // aquí ya tienes el hook listo.
    await this.showToast('Recuperación de contraseña próximamente 😉');
  }

  private async showToast(message: string) {
    const t = await this.toast.create({
      message,
      duration: 2000,
      position: 'top',
    });
    await t.present();
  }
}
