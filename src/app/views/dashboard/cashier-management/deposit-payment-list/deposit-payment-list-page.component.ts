import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-deposit-payment-list-page',
  templateUrl: './deposit-payment-list-page.component.html',
  styleUrls: ['./deposit-payment-list-page.component.scss']
})
export class DepositPaymentListPageComponent implements OnInit {
  dataSource: any[] = [];
  totalVND: number = 0;
  ngOnInit() {
    // Dữ liệu mẫu, sau này lấy từ backend
    this.dataSource = [
      {
        user: 'LETAN', so: 567, ngay: '28/07/2025', gio: '11:48:23', resCode: '07459', soPhong: '303', ngayDenDi: '28/07/2025 -> 30/07/2025', tenKhach: 'Mr., 01 DLX - GOWRISAN', congTy: '', tongTien: 1500000, doiTru: '', phuongThuc: 'Cash', kichHoat: true, soHoaDon: true, ngayHoaDi: '', tienTe: 'VND', ghiChu: 'DEPO CASH'
      },
      {
        user: 'LETAN', so: 568, ngay: '28/07/2025', gio: '12:59:00', resCode: '07465', soPhong: '201', ngayDenDi: '28/07/2025 -> 29/07/2025', tenKhach: 'Ms.,', congTy: '', tongTien: 1000000, doiTru: '', phuongThuc: 'Cash', kichHoat: true, soHoaDon: true, ngayHoaDi: '', tienTe: 'VND', ghiChu: 'DEPO ON Z'
      }
    ];
    this.totalVND = this.dataSource.reduce((sum, item) => sum + (item.tongTien || 0), 0);
  }
}
