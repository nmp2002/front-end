import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-cashier-management',
  templateUrl: './cashier-management.component.html',
  styleUrls: ['./cashier-management.component.scss']
})
export class CashierManagementComponent implements OnInit {
  fromDate: Date | string = '';
  toDate: Date | string = '';
  paymentMethod: string = 'ALL';
  paymentMethods: string[] = ['ALL', 'Bank', 'Cash', 'Card'];
  searchGuest: string = '';
  searchCompany: string = '';
  searchRoom: string = '';
  searchInvoice: string = '';
  searchResCode: string = '';
  searchDate: Date | string = '';
  filterPaid: boolean = false;
  filterInvoice: boolean = false;
  filterGuest: boolean = false;
  filterAll: boolean = true;
  fromTime: string = '';
  toTime: string = '';
  optionType: string = '';
  optionTypes: string[] = ['ALL', 'Option1', 'Option2'];

  invoiceList: any[] = [
    // Demo data, bạn thay bằng API thực tế
    {
      date: new Date(),
      time: '15:23:45',
      resCode: '000531',
      roomNo: '201',
      guestName: 'NGUYEN VAN HUY',
      company: 'WALKIN',
      stayTime: '15/07/2025-15/07/2025',
      totalAmount: 1400000,
      discount: 0,
      finalAmount: 1400000,
      deposit: 1400000,
      soldVND: 1400000,
      paid: 1400000,
      paymentMethod: 'Bank',
      currency: 'VND',
      selected: false
    },
    // ... thêm các dòng demo khác nếu muốn
  ];

  constructor() { }

  ngOnInit(): void {
    // Gọi API lấy danh sách hóa đơn ở đây nếu có
  }

  onSearch() {
    // Xử lý tìm kiếm/filter
  }

  onClear() {
    // Xóa trắng filter
    this.fromDate = '';
    this.toDate = '';
    this.paymentMethod = 'ALL';
    this.searchGuest = '';
    this.searchCompany = '';
    this.searchRoom = '';
    this.searchInvoice = '';
    this.searchResCode = '';
    this.searchDate = '';
    this.filterPaid = false;
    this.filterInvoice = false;
    this.filterGuest = false;
    this.filterAll = true;
  }

  onViewDetail() {
    // Xem chi tiết hóa đơn
  }

  onExportExcel() {
    // Xuất Excel
  }

  onPrintDetail() {
    // In chi tiết hóa đơn
  }

  onPrintList() {
    // In danh sách hóa đơn
  }

  onExit() {
    // Thoát
  }
}
