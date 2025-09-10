import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewEncapsulation,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TblNationality } from '../../../../model/TblNationality';
import { ReservationsService } from '../../../../_services/reservations.service';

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
  @Output() close = new EventEmitter<void>(); // Sự kiện để thông báo khi modal đóng
  constructor(
    public dialog: MatDialog,
    private reservationsService: ReservationsService
  ) {}
  searchCriteria: any = {
    tenKhach: '',
    gioiTinh: 'Cả hai',
    congTy: '',
    quocTich: '',
    tinhThanh: '',
    diaChi: '',
    ngayDen: '',
    ngayDi: '',
    loaiPhong: 'All',
    phongSo: '',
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
  ngOnInit(): void {}
  // Phương thức để đóng modal
  onClose(): void {
    this.close.emit(); // Phát ra sự kiện khi đóng modal
  }

  // Phương thức tìm kiếm khách hàng
  searchCustomer(): void {
    // Logic tìm kiếm khách hàng
    // console.log('Tìm kiếm với tiêu chí:', this.searchCriteria);
    this.reservationsService.searchGuests(this.searchCriteria).subscribe(
      (response: any) => {
        this.customers = response;
        // console.log('Kết quả tìm kiếm:', this.customers);
      },
      (error) => {
        console.error('Lỗi khi tìm kiếm khách hàng:', error);
      }
    );
    // Cập nhật customers dựa trên tiêu chí tìm kiếm
  }

  // Phương thức reset tiêu chí tìm kiếm
  resetSearch(): void {
    this.searchCriteria = {
      tenKhach: '',
      congTy: '',
      quocTich: '',
      tinhThanh: '',
      diaChi: '',
      ngayDen: '',
      ngayDi: '',
      loaiPhong: 'All',
      phongSo: '',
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
