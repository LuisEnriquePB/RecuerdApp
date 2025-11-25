import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonInput,
  IonButton,
  IonButtons,
  IonBackButton,
  IonImg,
  AlertController,
  LoadingController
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
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
    IonButtons,
    IonBackButton,
    IonImg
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
    private toast: ToastController,
    private alertCtrl: AlertController,       // ← agregado
    private loadingCtrl: LoadingController    // ← agregado
  ) {}

  async register(): Promise<void> {
    const name = (this.name ?? '').trim();
    const email = (this.email ?? '').trim();
    const pass = this.password ?? '';
    const conf = this.confirm ?? '';

    if (!name || !email || !pass || !conf) {
      await this.show('Completa todos los campos');
      return;
    }
    if (pass.length < 6) {
      await this.show('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (pass !== conf) {
      await this.show('Las contraseñas no coinciden');
      return;
    }

    const loading = await this.loadingCtrl.create({ message: 'Creando cuenta…' });
    await loading.present();

    try {
      await this.fb.signUpWithProfile(email, pass, name);

      // Cierra el loading antes del alert (clave en Android)
      await loading.dismiss().catch(() => {});

      const alert = await this.alertCtrl.create({
        header: 'Registro exitoso',
        message: `Se creó la cuenta para <b>${email}</b>.`,
        buttons: [{ text: 'OK' }]
      });
      await alert.present();

      // Navega solo después de que el usuario cierre el alert
      await alert.onDidDismiss();
      this.navCtrl.navigateBack('/login');
      return;

    } catch (e: any) {
      await loading.dismiss().catch(() => {});
      await this.show(e?.message || 'No se pudo registrar');
      return;
    }
  }

  goToLogin(): void {
    this.navCtrl.navigateBack('/login');
  }

  private async show(message: string) {
    const t = await this.toast.create({ message, duration: 2200, position: 'top' });
    await t.present();
    return t;
  }
}
