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
  // Thông tin nhóm đã chuẩn hóa để template dùng trực tiếp
  groupInfo: {
    id: any;
    resCode: number;
    rooms :number;
    name: string | null;
    numRooms: number | null;
    numGuests: number | null;
    adults?: number | null;
    children?: number | null;
    company: string | null;
    booker: string | null;
    bookerPhone: string | null;
    bookerEmail: string | null;
    note: string | null;
    groupNote: string | null;
  } | null = null;
  constructor() {
    // In ra detailReservation khi component khởi tạo
    // (chỉ in lần đầu, nếu muốn in mỗi lần popup mở thì dùng ngOnChanges)
    console.log('detailReservation:', this.detailReservation);
  }
  ngOnChanges() {
    // In ra mỗi khi detailReservation thay đổi (mỗi lần popup mở)
    console.log('detailReservation (ngOnChanges):', this.detailReservation);
    this.normalizeGroupInfo();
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

  private normalizeGroupInfo() {
    try {
      const g = this.detailReservation?.groupData || null;
      const h = this.detailReservation?.groupsInfo || null;
      const flat = this.detailReservation || {};
      const toNum = (v: any, d = 0) => {
        const n = Number(v);
        return isNaN(n) ? d : n;
      };
      const resCode = g?.resCode ?? flat.resCode ?? null;
      const id = g?.id ?? g?.groupResId ?? flat.groupResId ?? null;
      const code = g?.groupCode ?? g?.code ?? flat.groupCode ?? flat.code ?? null;
      const rooms = g?.rooms ?? g?.numRooms ?? flat.rooms ?? flat.numRooms ?? null;
      const name = h?.groupName ?? h?.name ?? flat.groupName ?? flat.name ?? null;
      const numRooms = (g?.numRooms ?? g?.noRooms ?? flat.numRooms ?? flat.noRooms) ?? null;
      const adults = toNum(g?.noAdults ?? g?.adults ?? flat.noAdults ?? flat.adults, 0);
      const children = toNum(g?.noChildren ?? g?.children ?? flat.noChildren ?? flat.children, 0);
      const numGuests = adults + children;
      const company = g?.company ?? g?.companyName ?? flat.company ?? flat.companyName ?? null;
      const booker = g?.booker ?? g?.bookerName ?? flat.booker ?? flat.bookerName ?? null;
      const bookerPhone = h?.phone ?? flat.phone ?? null;
      const bookerEmail = h?.email ?? flat.email ?? null;
      const note = g?.note ?? flat.note ?? null;
      const groupNote = g?.groupNote ?? flat.groupNote ?? null;

      if (id || code || name) {
        this.groupInfo = {
          id,
          resCode,
          name,
          numRooms,
          numGuests,
          rooms,
          adults,
          children,
          company,
          booker,
          bookerPhone,
          bookerEmail,
          note,
          groupNote,
        };
      } else {
        this.groupInfo = null;
      }
      // Debug nhẹ để xác nhận
      console.log('groupInfo:', this.groupInfo);
    } catch (e) {
      console.warn('normalizeGroupInfo error:', e);
      this.groupInfo = null;
    }
  }
}
