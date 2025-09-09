import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SystemSetupComponent } from './setup.component';

describe('  SmallFieldComponent ', () => {
  let component: SystemSetupComponent;
  let fixture: ComponentFixture<SystemSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SystemSetupComponent],
    }).compileComponents();
  });

  fixture = TestBed.createComponent(SystemSetupComponent);
  component = fixture.componentInstance;
  fixture.detectChanges();
});
