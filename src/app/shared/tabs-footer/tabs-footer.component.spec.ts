import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { TabsFooterComponent } from './tabs-footer.component';

describe('TabsFooterComponent', () => {
  let component: TabsFooterComponent;
  let fixture: ComponentFixture<TabsFooterComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [TabsFooterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TabsFooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
