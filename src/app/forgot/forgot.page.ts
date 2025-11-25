import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton,
  AlertController, LoadingController
} from '@ionic/angular/standalone';
import { NavController, ToastController } from '@ionic/angular';
import { FirebaseService } from '../services/firebase.service';

@Component({
  selector: 'app-forgot',
  templateUrl: './forgot.page.html',
  styleUrls: ['./forgot.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton
  ],
})
export class ForgotPage {
  email = '';

  constructor(
    private fb: FirebaseService,
    private navCtrl: NavController,
    private toast: ToastController,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController
  ) {}

  async sendReset() {
    const email = this.email.trim();
    if (!email) {
      this.quickToast('Escribe tu correo');
      return;
    }

    const loading = await this.loadingCtrl.create({ message: 'Enviando…' });
    await loading.present();

    try {
      // Usa tu método actual del servicio (compatibilidad total)
      await this.fb.resetPassword(email);

      await loading.dismiss();

      // ALERTA estilo “registro exitoso”
      const alert = await this.alertCtrl.create({
        header: 'Correo enviado',
        message: `Hemos enviado un enlace de recuperación a <b>${email}</b>. Revisa tu bandeja de entrada o spam.`,
        buttons: [{
          text: 'OK',
          handler: () => this.navCtrl.navigateBack('/login')
        }]
      });
      await alert.present();

    } catch (e: any) {
      await loading.dismiss();
      this.quickToast(e?.message || 'No se pudo enviar el correo de recuperación');
    }
  }

  goToLogin() {
    this.navCtrl.navigateBack('/login');
  }

  private async quickToast(message: string) {
    const t = await this.toast.create({ message, duration: 2200, position: 'top' });
    await t.present();
  }
}
