import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton,
  IonButtons, IonBackButton, IonImg
} from '@ionic/angular/standalone';
import { NavController, ToastController } from '@ionic/angular';
import { FirebaseService } from '../services/firebase.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton,
    IonButtons, IonBackButton, IonImg
  ],
})
export class RegisterPage {
  name = '';
  email = '';
  password = '';
  confirm = '';

  constructor(
    private fb: FirebaseService,
    private navCtrl: NavController,
    private toast: ToastController
  ) {}

  async register() {
    try {
      const name = this.name.trim();
      const email = this.email.trim();
      const pass = this.password;
      const conf = this.confirm;

      if (!name || !email || !pass || !conf) {
        return this.show('Completa todos los campos');
      }
      if (pass.length < 6) {
        return this.show('La contraseña debe tener al menos 6 caracteres');
      }
      if (pass !== conf) {
        return this.show('Las contraseñas no coinciden');
      }

      await this.fb.signUpWithProfile(email, pass, name);

      await this.show('Registro exitoso');
      this.navCtrl.navigateBack('/login');
    } catch (e: any) {
      await this.show(e?.message || 'No se pudo registrar');
    }
  }

  goToLogin() {
    this.navCtrl.navigateBack('/login');
  }

  private async show(message: string) {
    const t = await this.toast.create({ message, duration: 2200, position: 'top' });
    await t.present();
  }
}
