import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'app-res-detail',
  templateUrl: './res-detail.component.html',
  styleUrls: ['./res-detail.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class ResDetailComponent {
  @Input() isDetailPopupVisible: boolean = false;
  @Input() detailReservation: any = {};
  @Output() closeDetailPopup = new EventEmitter<void>();
  isGuestsPopupVisible: boolean = false;
  isRoomRateDetailVisible: boolean = false;
  constructor() {
    // In ra detailReservation khi component khởi tạo
    // (chỉ in lần đầu, nếu muốn in mỗi lần popup mở thì dùng ngOnChanges)
    console.log('detailReservation:', this.detailReservation);
  }
  ngOnChanges() {
    // In ra mỗi khi detailReservation thay đổi (mỗi lần popup mở)
    console.log('detailReservation (ngOnChanges):', this.detailReservation);
  }
  onClose() {
    this.closeDetailPopup.emit();
  }

  viewRoomRateDetail() {
    this.isRoomRateDetailVisible = true;
  }

  closeRoomRateDetail() {
    this.isRoomRateDetailVisible = false;
  }

  viewRoomChargeDetail() {
    console.log('Xem chi tiết tiền phòng');
  }

  viewReservationHistory() {
    console.log('Lịch sử thao tác booking');
  }

  viewRoomChangeHistory() {
    console.log('Quá trình chuyển phòng');
  }

  viewGuestsInRoom() {
    console.log('Chi tiết khách trong phòng');
  }
  // Trả về tên khách là manager (manager=1) trong linkGuests
  getManagerName(): string {
    if (
      !this.detailReservation ||
      !Array.isArray(this.detailReservation.linkGuests) ||
      !Array.isArray(this.detailReservation.guests)
    )
      return '';
    const managerLink = this.detailReservation.linkGuests.find(
      (lg: any) => lg.manager === 1
    );
    if (managerLink) {
      const guest = this.detailReservation.guests.find(
        (g: any) => g.id === managerLink.guestId
      );
      return guest ? guest.firstName : '';
    }
    return '';
  }
}
