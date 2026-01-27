import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewEncapsulation,
  ChangeDetectorRef,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TblNationality } from '../../../../model/TblNationality';
import { ReservationsService } from '../../../../_services/reservations.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-find-customer-modal',
  templateUrl: './find-customer-modal.component.html',
  styleUrls: ['./find-customer-modal.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class FindCustomerModalComponent {
  @Input() isFindCustomerModalOpen = false; // Biến điều khiển hiển thị modal
  @Input() dataNationality: any[] = [];
  @Input() dataCompanies: any[] = [];
  @Input() roomTypes: any[] = [];
  @Input() allRooms: any[] = [];
  @Output() close = new EventEmitter<void>(); // Sự kiện để thông báo khi modal đóng
  @Output() select = new EventEmitter<any>(); // Sự kiện để thông báo khi modal chọn
  constructor(
    public dialog: MatDialog,
    private reservationsService: ReservationsService,
    private cdr: ChangeDetectorRef
  ) { }
  searchCriteria: any = {
    tenKhach: null,
    gioiTinh: 'Cả hai',
    congTy: null,
    quocTich: null,
    tinhThanh: null,
    diaChi: null,
    ngayDen: null,
    ngayDi: null,
    loaiPhong: 'All',
    phongSo: null,
    khachDen: false,
    khachDi: false,
    inHouse: false,
    khachDoi: false,
    tatCa: true,
  };
  // Danh sách dữ liệu cho dropdowns (có thể thay đổi sau khi lấy từ API)
  loaiCongTyList: any[] = [];
  congTyList: any[] = [];
  quocTichList: any[] = [];
  tinhThanhList: any[] = [];
  customers: any[] = []; // Mảng khách hàng tìm kiếm
  selectedRowKeys: any[] = [];
  roomFilter: any[] = [];
  ngOnInit(): void {
    this.roomFilter = this.allRooms;
  }
  // Phương thức để đóng modal
  onClose(): void {
    this.close.emit(); // Phát ra sự kiện khi đóng modal
  }
  onSelect(): void {
    let guest = this.customers.find(
      (customer) => customer.index === this.selectedRowKeys[0]
    );

    this.select.emit(guest);
    this.close.emit(); // Đóng modal sau khi chọn
  }

  onOptionChange(field: keyof typeof this.searchCriteria, value: boolean) {
    // 👇 phải tự gán lại để searchCriteria cập nhật
    this.searchCriteria[field] = value;

    const count =
      +this.searchCriteria.khachDen +
      +this.searchCriteria.khachDi +
      +this.searchCriteria.inHouse +
      +this.searchCriteria.khachDoi;
    console.log(this.searchCriteria);

    if (count === 4) {
      setTimeout(() => {
        this.searchCriteria.khachDen = false;
        this.searchCriteria.khachDi = false;
        this.searchCriteria.inHouse = false;
        this.searchCriteria.khachDoi = false;
        this.searchCriteria.tatCa = true;
      });
    } else if (count === 0) {
      this.searchCriteria.tatCa = true;
    } else {
      this.searchCriteria.tatCa = false;
    }
  }

  onTatCaChange(value: boolean) {
    this.searchCriteria.tatCa = value;

    // Khi thay đổi "Tất cả" -> clear 4 ô con
    if (!value) {
      this.searchCriteria.tatCa = true;
      return;
    }
    this.searchCriteria.khachDen = false;
    this.searchCriteria.khachDi = false;
    this.searchCriteria.inHouse = false;
    this.searchCriteria.khachDoi = false;
  }

  onNgayDiChange(e: any): void {
    // Bỏ qua nếu change không phải do user (do code set lại value)
    if (!e.event) return;

    if (this.searchCriteria.ngayDen) {
      if (e.value < this.searchCriteria.ngayDen) {
        Swal.fire({
          icon: 'error',
          title: 'Lỗi',
          text: 'Ngày đi phải sau ngày đến!',
          timer: 3000,
        }).then(() => {
          this.searchCriteria.ngayDi = null; // model
        });
      }
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Lỗi',
        text: 'Vui lòng chọn ngày đến trước!',
        timer: 3000,
      }).then(() => {
        this.searchCriteria.ngayDi = null; // model
        e.component.option('value', null); // UI
      });
    }
  }
  onRoomTypeChange(e: any): void {
    // Bỏ qua nếu change không phải do user (do code set lại value)
    if (!e.event) return;

    if (e.value === 'All') {
      this.roomFilter = this.allRooms;
      this.searchCriteria.phongSo = null;
    } else {
      this.roomFilter = this.allRooms.filter(
        (room) => room.roomTypeCode === e.value
      );
      this.searchCriteria.phongSo = null;
    }
  }
  // Phương thức tìm kiếm khách hàng
  searchCustomer(): void {
    // Logic tìm kiếm khách hàng
    // console.log('Tìm kiếm với tiêu chí:', this.searchCriteria);
    this.reservationsService.searchGuests(this.searchCriteria).subscribe(
      (response: any) => {
        this.customers = response;
        this.cdr.markForCheck();
        // console.log('Kết quả tìm kiếm:', this.customers);
      },
      (error) => {
        // console.error('Lỗi khi tìm kiếm khách hàng:', error);
      }
    );
    // Cập nhật customers dựa trên tiêu chí tìm kiếm
  }

  // Phương thức reset tiêu chí tìm kiếm
  resetSearch(): void {
    this.searchCriteria = {
      tenKhach: null,
      congTy: null,
      quocTich: null,
      tinhThanh: null,
      diaChi: null,
      ngayDen: null,
      ngayDi: null,
      loaiPhong: 'All',
      phongSo: null,
      khachDen: false,
      khachDi: false,
      inHouse: false,
      khachDoi: false,
      tatCa: true,
      gioiTinh: 'Cả hai',
    };
    this.customers = []; // Reset danh sách khách hàng
  }
}
