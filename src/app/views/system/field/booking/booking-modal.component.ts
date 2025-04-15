// booking-modal.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { TblBooking } from '../../../../model/tblBooking';

@Component({
  selector: 'app-booking-modal',
  templateUrl: './booking-modal.component.html',
  styleUrls: ['./booking-modal.component.scss']
})
export class BookingModalComponent {
  @Input() booking?: TblBooking; 
  @Output() formClosed = new EventEmitter<void>();

  save() {
    if (this.booking) {
      console.log('Đang lưu booking:', this.booking);
     
    } else {
      console.error('Không có dữ liệu booking để lưu.');
    }
  }

  close() {
    this.formClosed.emit();
  }
}
