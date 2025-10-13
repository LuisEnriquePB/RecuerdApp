import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [IonicModule, CommonModule, FormsModule],
})
export class HomePage {
  tasks: { name: string; done: boolean }[] = [];

  constructor(private router: Router) {}

  addTask() {
    const name = prompt('Nueva tarea:');
    if (name) {
      this.tasks.push({ name, done: false });
    }
  }

  logout() {
    this.router.navigate(['/login']);
  }
}

