import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TblNationality } from '../../../../model/TblNationality';
import { ReservationsService } from '../../../../_services/reservations.service';

@Component({
  selector: 'app-find-customer-modal',
  templateUrl: './find-customer-modal.component.html',
  styleUrls: ['./find-customer-modal.component.scss']
})
export class FindCustomerModalComponent {
  @Input() isFindCustomerModalOpen = false; // Biến điều khiển hiển thị modal
  @Output() close = new EventEmitter<void>(); // Sự kiện để thông báo khi modal đóng
  constructor(public dialog: MatDialog, private reservationsService: ReservationsService) { }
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
  dataNationality: { id: number | undefined; name: string | undefined }[] = [];
  ngOnInit(): void {
    this.loadNationality(); // Gọi hàm để tải danh sách quốc tịch
  }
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

  loadNationality(): void {
    this.reservationsService.getNationality().subscribe(
      (data: TblNationality[]) => {
        this.dataNationality = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));

      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }


}
