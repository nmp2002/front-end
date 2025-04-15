import { Component, EventEmitter, Output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { UpdateModalComponent } from '../update-modal/update-modal.component';
@Component({
  selector: 'app-find-customer-modal',
  templateUrl: './find-customer-modal.component.html',
  styleUrls: ['./find-customer-modal.component.scss']
})
export class FindCustomerModalComponent {
  @Output() close = new EventEmitter<void>(); // Sự kiện để thông báo khi modal đóng
  constructor(public dialog: MatDialog) {}
  searchCriteria: any = {
    tenKhach: '',
    congTy: '',
    quocTich: '',
    tinhThanh: '',
    diaChi: '',
    ngayDen: '',
    ngayDi: '',
    hangPhong: '',
    phongSo: '',
    khachDen: false,
    khachDi: false,
    inHouse: false,
    khachDoi: false,
    tatCa: false,
  };
    // Danh sách dữ liệu cho dropdowns (có thể thay đổi sau khi lấy từ API)
    loaiCongTyList: any[] = [];
    congTyList: any[] = [];
    quocTichList: any[] = [];
    tinhThanhList: any[] = [];
    hangPhongList: any[] = [];
  customers: any[] = []; // Mảng khách hàng tìm kiếm

  // Phương thức để đóng modal
  onClose(): void {
    this.close.emit(); // Phát ra sự kiện khi đóng modal
  }

  // Phương thức tìm kiếm khách hàng
  searchCustomer(): void {
    // Logic tìm kiếm khách hàng
    console.log('Tìm kiếm với tiêu chí:', this.searchCriteria);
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
      hangPhong: '',
      phongSo: '',
      khachDen: false,
      khachDi: false,
      inHouse: false,
      khachDoi: false,
      tatCa: false,
    };
    this.customers = []; // Reset danh sách khách hàng
  }

  openUpdateModal(): void {
    const dialogRef = this.dialog.open(UpdateModalComponent, {
      width: '600px',  // Kích thước modal có thể tùy chỉnh
      data: { /* Dữ liệu cần truyền vào modal, ví dụ thông tin khách hàng */ }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Xử lý kết quả sau khi modal đóng lại, có thể cập nhật dữ liệu nếu cần
        console.log('Dữ liệu cập nhật:', result);
      }
    });
  }


}
