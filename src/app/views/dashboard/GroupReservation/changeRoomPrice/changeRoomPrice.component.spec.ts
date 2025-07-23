import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChangeRoomPriceComponent } from './changeRoomPrice.component';

describe('  SelectRoomComponent ', () => {
  let component: ChangeRoomPriceComponent;
  let fixture: ComponentFixture<ChangeRoomPriceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ChangeRoomPriceComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ChangeRoomPriceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
