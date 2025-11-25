import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReminderDetailPage } from './reminder-detail.page';

describe('ReminderDetailPage', () => {
  let component: ReminderDetailPage;
  let fixture: ComponentFixture<ReminderDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ReminderDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
