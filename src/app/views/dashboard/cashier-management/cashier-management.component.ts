
  // Luôn giữ 2 dòng tổng ở cuối bảng khi sort/filter



import { Component, OnInit } from '@angular/core';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblGuestInvoice } from 'src/app/model/TblGuestInvoice';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';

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
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  dataCurrency: any[] = [];
  optionType: string = '';
  optionTypes: string[] = ['ALL', 'Option1', 'Option2'];
  dataSource: any[] = [];
  invoiceColorMap: { [key: string]: string } = {};
  colorToggle = false;
  invoiceList = {
    id: null,
    invoiceNumber: null,
    guestResId: null,
    datePayment: new Date(),
    timePayment: null,
    amount: null,
    discount: null,
    bankFee: null,
    vat: null,
    service: null,
    currencyId: null,
    groupResId: null,
    staffId: null,
    note: '',
    tableName: '',
    invoiceType: '',
    customerName: '',
    companyName: '',
    address: '',
    taxNo: '',
    completed: null,
    invoiceStatus: null,
    debtDate: null,
    debtTime: null,
    companyId: null,
    isUsd: null,
    roomCodeList: '',
    rateExchange: null,
    confirmNum: '',

    resCode: null as number | null,
    roomNo: null as number | null,
    guestName: '',
    stayPeriod: '',
    paymentMethod: '',
    currency: '',
    depositAmount: null,
    finalAmount: null,
    priceInVnd: null,
    depositId: '',
    paymentId: null
  };



  constructor(private guestInvoiceService: GuestInvoiceService, private reservationService: ReservationsService) { }

  ngOnInit(): void {
    this.loadPaymentOption();
    this.loadCurrency();
    this.loadData();
      this.calculateCustomSummary = this.calculateCustomSummary.bind(this);
  }

  loadData() {
    console.log('Dữ liệu gửi đi:', this.invoiceList);
    this.reservationService.searchGuestInvoice(this.invoiceList).subscribe({
      next: (res) => {
        this.dataSource = res;
        console.log('Dữ liệu nhận về:', this.dataSource);
      },
      error: (err) => {
        console.error('Lỗi khi load dữ liệu:', err);
      }
    });
  }
  onSearch() {
    // Xử lý tìm kiếm/filter
  }
  loadPaymentOption(): void {
    this.reservationService.getPayment().subscribe(
      (data: TblPaymentOptions[]) => {
        this.dataPayment = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log("Phương thức thanh toán:", this.dataPayment);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  loadCurrency(): void {
    this.reservationService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        this.dataCurrency = data;
      },
      (error: any) => {
        console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }
  calculateFinalAmount(rowData: any) {
    return (Number(rowData.amount) || 0) - (Number(rowData.discount) || 0);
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
  getCurrencyCode = (row: any): string => {
    const currency = this.dataCurrency.find(c => c.id === row.currencyId);
    return currency ? currency.code : '';
  };
  getPaymentMethod = (row: any): string => {
    if (!row?.paymentId) return '';
    const payment = this.dataPayment.find(c => c.id === Number(row.paymentId));
    return payment?.name || '';
  };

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
 public calculateCustomSummary(options: any) {
  if (options.summaryProcess !== 'finalize') return;

  const rows = options.component.getVisibleRows();
  let total = 0;

  for (const row of rows) {
    const data = row.data;
    if (!data) continue;
      console.log('Row data:', data);
    const currencyId = data.currencyId;
    const isClone = data.isClone;

    if (options.name.endsWith('VND') && currencyId === 2) {
      if (options.name === 'amountVND') total += Number(data.amount) || 0;
      if (options.name === 'discountVND') total += Number(data.discount) || 0;
      if (options.name === 'depositVND') total += Number(data.depositAmount) || 0;
      if (options.name === 'finalVND') {
        const finalAmount = isClone && data.cloneFinalAmount !== undefined
          ? Number(data.cloneFinalAmount)
          : (Number(data.amount) || 0) - (Number(data.discount) || 0);
        total += finalAmount;
      }
    }

    if (options.name.endsWith('USD') && currencyId === 1) {
      if (options.name === 'amountUSD') total += Number(data.amount) || 0;
      if (options.name === 'discountUSD') total += Number(data.discount) || 0;
      if (options.name === 'depositUSD') total += Number(data.depositAmount) || 0;
      if (options.name === 'finalUSD') {
        const finalAmount = isClone && data.cloneFinalAmount !== undefined
          ? Number(data.cloneFinalAmount)
          : (Number(data.amount) || 0) - (Number(data.discount) || 0);
        total += finalAmount;
      }
    }
  }

  options.totalValue = total;
}




}
