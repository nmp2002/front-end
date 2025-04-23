import { ComponentFixture, TestBed } from '@angular/core/testing';

<<<<<<<< HEAD:src/app/views/dashboard/GroupReservation/selectRoom/selectRoom.component.spec.ts
import { SelectRoomComponent } from './selectRoom.component'

describe('  SelectRoomComponent ', () => {
  let component: SelectRoomComponent;
  let fixture: ComponentFixture<SelectRoomComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SelectRoomComponent],
========
import {  ReservationComponent } from './Reservation.component';

describe('  SmallFieldComponent ', () => {
  let component:   ReservationComponent ;
  let fixture: ComponentFixture<   ReservationComponent >;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [   ReservationComponent ]
>>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d:src/app/views/dashboard/GroupReservation/selectRoom/Reservation.component.spec.ts
    }).compileComponents();
  });

  beforeEach(() => {
<<<<<<<< HEAD:src/app/views/dashboard/GroupReservation/selectRoom/selectRoom.component.spec.ts
    fixture = TestBed.createComponent(SelectRoomComponent);
========
    fixture = TestBed.createComponent(   ReservationComponent );
>>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d:src/app/views/dashboard/GroupReservation/selectRoom/Reservation.component.spec.ts
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
