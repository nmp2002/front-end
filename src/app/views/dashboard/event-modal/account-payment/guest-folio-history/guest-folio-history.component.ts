import { Component, OnInit } from '@angular/core';

interface GuestFilter {
  fullName: string;
  company: string;
  resCode: string;
  groupCode: string;
  groupName: string;
  nationality: string;
  fromDate: string | number | Date;
  toDate: string | number | Date;
  room: string;
  byCheckout: boolean;
  checkedOut: boolean;
  checkedIn: boolean;
  eqFrom: boolean;
  eqTo: boolean;
}

@Component({
  selector: 'app-guest-folio-history',
  templateUrl: './guest-folio-history.component.html',
  styleUrls: ['./guest-folio-history.component.scss']
})
export class GuestFolioHistoryComponent implements OnInit {

  filter: GuestFilter = {
    fullName: '',
    company: 'Tất cả',
    resCode: '',
    groupCode: '',
    groupName: '',
    nationality: 'Tất cả',
    fromDate: '',
    toDate: '',
    room: '',
    byCheckout: false,
    checkedOut: false,
    checkedIn: false,
    eqFrom: false,
    eqTo: false
  };

  companyList = ['Tất cả', 'Công ty A', 'Công ty B'];
  nationalityList = ['Tất cả', 'Việt Nam', 'USA', 'Japan'];

  // Dữ liệu demo cho data grid chính
  guestList: any[] = [];

  // Dữ liệu demo cho chi tiết (bảng dưới)
  detailList: any[] = [];

  constructor() {}

  ngOnInit(): void {
    // demo data - bạn thay bằng gọi API thật
    this.guestList = [
      {
        room: '201',
        guestName: '01 EXE - CHENG CHE',
        checkin: '27/07/2025 16:38:52',
        checkout: '28/07/2025 11:57:14',
        nights: 1,
        roomAmount: 1702000,
        minibar: 0,
        bar: 0,
        restaurant: 0,
        laundry: 0,
        phone: 0,
        other: 0,
        total: 1702000
      },
      {
        room: '202',
        guestName: '01 DLX - GOWRISANKA',
        checkin: '27/07/2025 12:49:25',
        checkout: '29/07/2025 12:00:00',
        nights: 2,
        roomAmount: 1400000,
        minibar: 0,
        bar: 0,
        restaurant: 0,
        laundry: 0,
        phone: 0,
        other: 0,
        total: 1400000
      }
      // ... thêm rows demo nếu cần
    ];

    this.detailList = [
      { item: 'RC, ROOM CHARGE', unit: 'LT', price: 1419075, qty: 1, amount: 1419075, currency: 'VND', note: '25-26/7' }
    ];
  }

  onSearch(): void {
    console.log('Search filter =', this.filter);
    // gọi API ở đây và set this.guestList / this.detailList
  }

  onClear(): void {
    this.filter = {
      fullName: '',
      company: 'Tất cả',
      resCode: '',
      groupCode: '',
      groupName: '',
      nationality: 'Tất cả',
      fromDate: '',
      toDate: '',
      room: '',
      byCheckout: false,
      checkedOut: false,
      checkedIn: false,
      eqFrom: false,
      eqTo: false
    };
    console.log('Filters reset');
  }

  onPrintList(): void {
    console.log('In danh sách');
    // thực hiện in danh sách
  }

  onExportExcel(): void {
    console.log('Export excel');
    // xuất file excel
  }

  onExit(): void {
    console.log('Thoát modal/đóng');
    // đóng modal / navigate
  }

  onPrint(): void {
    console.log('In dọc (side print)');
    // in chi tiết
  }

  // khi chọn 1 row trong guestList, load detailList tương ứng
  onRowClick(e: any): void {
    const data = e.data;
    console.log('Row click', data);
    // demo: set detailList theo row
    this.detailList = [
      { item: 'RC, ROOM CHARGE', unit: 'LT', price: data.roomAmount, qty: 1, amount: data.roomAmount, currency: 'VND', note: 'Ghi chú' }
    ];
  }
}
