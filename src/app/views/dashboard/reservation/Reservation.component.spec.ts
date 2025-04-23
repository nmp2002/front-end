import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReservationComponent } from './Reservation.component';

describe('  SmallFieldComponent ', () => {
  let component: ReservationComponent;
  let fixture: ComponentFixture<ReservationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ReservationComponent],
    }).compileComponents();
  });

  fixture = TestBed.createComponent(ReservationComponent);
  component = fixture.componentInstance;
  fixture.detectChanges();
});
