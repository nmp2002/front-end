


import { Component, OnInit, Renderer2 } from '@angular/core';
import { Router } from '@angular/router';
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
  selectedRowKey: any = null;
  fromDate: string | number | Date = new Date();
  toDate: string | number | Date = new Date();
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



  constructor(
    private guestInvoiceService: GuestInvoiceService,
    private reservationService: ReservationsService,
    private router: Router,
    private renderer: Renderer2
  ) { }

  ngOnInit(): void {
    // Set default fromDate and toDate to today
    const today = new Date();
    this.fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    this.toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    this.loadPaymentOption();
    this.loadCurrency();
    this.loadData();
    this.calculateCustomSummary = this.calculateCustomSummary.bind(this);
  }

  loadData() {
    // Đảm bảo chỉ lấy các hóa đơn có datePayment nằm trong khoảng fromDate - toDate
    console.log('Dữ liệu gửi đi:', this.invoiceList);
    this.reservationService.searchGuestInvoice(this.invoiceList).subscribe({
      next: (res) => {


        // Lọc dữ liệu theo datePayment nằm trong khoảng fromDate - toDate và theo mã đặt phòng nếu có
        let filtered = res;
        // Lọc theo ngày
        if (this.fromDate && this.toDate) {
          const from = new Date(this.fromDate as any);
          from.setHours(0, 0, 0, 0);
          const to = new Date(this.toDate as any);
          to.setHours(23, 59, 59, 999);
          filtered = filtered.filter((item: any) => {
            if (!item.datePayment) return false;
            const date = new Date(item.datePayment).getTime();
            return date >= from.getTime() && date <= to.getTime();
          });
        }

        // Lọc theo timePayment (fromTime/toTime)
        if (this.fromTime && this.toTime) {
          filtered = filtered.filter((item: any) => {
            if (!item.timePayment) return false;
            let time: Date;
            if (typeof item.timePayment === 'string' || typeof item.timePayment === 'number') {
              time = new Date(item.timePayment);
            } else {
              return false;
            }
            const h = time.getHours().toString().padStart(2, '0');
            const m = time.getMinutes().toString().padStart(2, '0');
            const t = `${h}:${m}`;
            return t >= this.fromTime && t <= this.toTime;
          });
        }

        if (this.invoiceList.resCode) {
          filtered = filtered.filter((item: any) => {
            // Có thể là guestResId hoặc resCode tùy backend trả về
            return item.guestResId == this.invoiceList.resCode || item.resCode == this.invoiceList.resCode;
          });
        }
        this.dataSource = filtered;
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
    const today = new Date();
    this.fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    this.toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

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
    if (!this.selectedRowKey) {
      alert('Vui lòng chọn một hóa đơn để xem chi tiết!');
      return;
    }
    // Debug: log toàn bộ dataSource và selectedRowKey
    console.log('dataSource:', this.dataSource);
    console.log('selectedRowKey:', this.selectedRowKey);
    // Luôn lấy guestResId nếu có, nếu không thì lấy resCode, nếu không thì lấy chính giá trị đó
    let guestResId = null;
    if (typeof this.selectedRowKey === 'object' && this.selectedRowKey !== null) {
      guestResId = this.selectedRowKey.guestResId || this.selectedRowKey.resCode || this.selectedRowKey.id;
    } else {
      guestResId = this.selectedRowKey;
    }
    console.log('Xem chi tiết hóa đơn với guestResId:', guestResId);
    if (!guestResId) {
      alert('Không tìm thấy guestResId!');
      return;
    }
    sessionStorage.setItem('his', 'cashier');
    this.router.navigate(['/dashboard/account-payment', guestResId]);
  }
   // Đảm bảo luôn set selectedRowKey là object, không phải id
  onRowSelectionChanged(e: any) {
    if (e && e.selectedRowsData && e.selectedRowsData.length > 0) {
      this.selectedRowKey = e.selectedRowsData[0];
    } else {
      this.selectedRowKey = null;
    }
  }
  onEdit() {
    if (!this.selectedRowKey) {
      alert('Vui lòng chọn một hóa đơn để sửa!');
      return;
    }
    // Thực hiện logic sửa chi tiết với this.selectedRowKey
    console.log('Sửa hóa đơn:', this.selectedRowKey);
    // TODO: Hiển thị form sửa hoặc chuyển sang trang sửa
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
    // Validate và tự động format giá trị giờ khi nhập vào fromTime/toTime
  onTimeTextBoxChanged(e: any, control: 'fromTime' | 'toTime') {
    let value = e && typeof e === 'object' && 'value' in e ? e.value : e;
    // Nếu nhập đủ 6 số mà không có dấu :, tự động thêm vào
    if (/^\d{6}$/.test(value)) {
      value = `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4)}`;
    }
    // Nếu đúng định dạng HH:mm:ss thì kiểm tra hợp lệ
    let isValid = false;
    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
      const [hh, mm, ss] = value.split(':').map(Number);
      isValid = hh >= 0 && hh < 24 && mm >= 0 && mm < 60 && ss >= 0 && ss < 60;
    }
    if (isValid) {
      this[control] = value;
    } else {
      this[control] = '';
      setTimeout(() => {
        this[control] = '';
        const input: HTMLInputElement | null = document.querySelector(`input[name='${control}']`);
        if (input) {
          this.renderer.setProperty(input, 'value', '');
          const event = new Event('input', { bubbles: true });
          input.dispatchEvent(event);
        }
      });
    }
  }

  // Đảm bảo hàm calculateCustomSummary là property để binding template không lỗi
  calculateCustomSummary = (options: any) => {
    if (!options || options.summaryProcess !== 'finalize' || !options.name) return;

    console.log('calculateCustomSummary called for:', options.name);
    let total = 0;
    const seen = new Set<string>();
    for (const data of this.dataSource) {
      if (!data) continue;
      const currencyId = data.currencyId;
      const currencyCode = data.currency || '';
      const isClone = data.isClone;
      const id = data.id;
      const invoiceNumber = data.invoiceNumber;
      const key = id + '-' + currencyId;
      // Nếu id+currencyId xuất hiện nhiều lần:
      const sameIdCurrencyRows = this.dataSource.filter(d => d.id === id && d.currencyId === currencyId);
      if (sameIdCurrencyRows.length > 1) {
        // Nếu tồn tại dòng cùng id+currencyId mà invoiceNumber khác null, chỉ cộng dòng invoiceNumber null
        if (seen.has(key)) continue;
        if (sameIdCurrencyRows.some(d => d.invoiceNumber !== null)) {
          if (invoiceNumber !== null) continue;
        }
        seen.add(key);
      }
      // Nếu id+currencyId là duy nhất thì vẫn cộng bình thường
      console.log('Row:', data, 'currencyId:', currencyId, 'currency:', currencyCode);

      // Tổng tiền VND
      if (options.name === 'totalVND' && (currencyId === 2 || currencyId === 'VND' || currencyCode === 'VND')) {
        total += Number(data.amount) || 0;
      }
      // Tổng tiền USD
      if (options.name === 'totalUSD' && (currencyId === 1 || currencyId === 'USD' || currencyCode === 'USD')) {
        total += Number(data.amount) || 0;
      }
      // Các tổng khác giữ nguyên
      if (typeof options.name === 'string' && options.name.endsWith('VND') && (currencyId === 2 || currencyId === 'VND' || currencyCode === 'VND')) {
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
      if (typeof options.name === 'string' && options.name.endsWith('USD') && (currencyId === 1 || currencyId === 'USD' || currencyCode === 'USD')) {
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

    console.log('Total for', options.name, '=', total);
    options.totalValue = total;
  };




}
