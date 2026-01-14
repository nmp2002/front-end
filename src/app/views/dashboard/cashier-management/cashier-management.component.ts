
import { Component, OnInit, Renderer2, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblGuestInvoice } from 'src/app/model/TblGuestInvoice';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';

@Component({
  selector: 'app-cashier-management',
  templateUrl: './cashier-management.component.html',
  styleUrls: ['./cashier-management.component.scss']
})

export class CashierManagementComponent implements OnInit {
  @ViewChild('fromTimeBoxRef') fromTimeBoxRef: any;
  @ViewChild('toTimeBoxRef') toTimeBoxRef: any;
  depositPaymentListVisible = false;
  depositPaymentListData: any[] = [];
  depositPaymentListTotalVND: number = 0;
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
  breakfastPopupVisible = false;
  breakfastData: any = {};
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
    paymentId: null,
    // Thêm các trường filter chuỗi cho binding template
    roomNoFilter: '',
    invoiceNumberFilter: '',
    guestResIdFilter: '',
    arrivalDateFrom: null,
    arrivalDateTo: null
  };



  constructor(
    private guestInvoiceService: GuestInvoiceService,
    private reservationService: ReservationsService,
    private router: Router,
    private renderer: Renderer2,
    private routerService: RouterService
  ) { }
  openDepositPaymentList() {
    // Dữ liệu mẫu, sau này lấy từ backend
    this.depositPaymentListData = [
      {
        user: 'LETAN', so: 567, ngay: '28/07/2025', gio: '11:48:23', resCode: '07459', soPhong: '303', ngayDenDi: '28/07/2025 -> 30/07/2025', tenKhach: 'Mr., 01 DLX - GOWRISAN', congTy: '', tongTien: 1500000, doiTru: '', phuongThuc: 'Cash', kichHoat: true, soHoaDon: true, ngayHoaDi: '', tienTe: 'VND', ghiChu: 'DEPO CASH'
      },
      {
        user: 'LETAN', so: 568, ngay: '28/07/2025', gio: '12:59:00', resCode: '07465', soPhong: '201', ngayDenDi: '28/07/2025 -> 29/07/2025', tenKhach: 'Ms.,', congTy: '', tongTien: 1000000, doiTru: '', phuongThuc: 'Cash', kichHoat: true, soHoaDon: true, ngayHoaDi: '', tienTe: 'VND', ghiChu: 'DEPO ON Z'
      }
    ];
    this.depositPaymentListTotalVND = this.depositPaymentListData.reduce((sum, item) => sum + (item.tongTien || 0), 0);
    this.depositPaymentListVisible = true;
  }

  ngOnInit(): void {
    // Nếu có session thì khôi phục trạng thái
    const session = sessionStorage.getItem('cashier-session');
    if (session) {
      const state = JSON.parse(session);
      this.fromDate = state.fromDate ? new Date(state.fromDate) : new Date();
      this.toDate = state.toDate ? new Date(state.toDate) : new Date();
      this.fromTime = state.fromTime || '';
      this.toTime = state.toTime || '';
      if (state.filter) {
        this.invoiceList = { ...this.invoiceList, ...state.filter };
      }
      setTimeout(() => window.scrollTo(0, state.scroll || 0), 100);
      // Xóa session sau khi dùng nếu muốn
      // sessionStorage.removeItem('cashier-session');
    } else {
      // Set default fromDate and toDate to today
      const today = new Date();
      this.fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      this.toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    }

    this.loadPaymentOption();
    this.loadCurrency();
    this.loadData();
    this.calculateCustomSummary = this.calculateCustomSummary.bind(this);
  }

  loadData() {
    // Đảm bảo chỉ lấy các hóa đơn có datePayment nằm trong khoảng fromDate - toDate
    console.log('Dữ liệu gửi đi:', this.invoiceList);
    // Nếu từ giờ > đến giờ thì gán lại ngày theo giờ
    if (this.fromTime && this.toTime && this.fromTime > this.toTime) {
      if (this.fromDate && this.toDate) {
        const fromDateWithTime = new Date(this.fromDate as any);
        const [fh, fm, fs] = this.fromTime.split(':').map(Number);
        fromDateWithTime.setHours(fh, fm, fs || 0, 0);
        const toDateWithTime = new Date(this.toDate as any);
        const [th, tm, ts] = this.toTime.split(':').map(Number);
        toDateWithTime.setHours(th, tm, ts || 0, 0);
        this.fromDate = fromDateWithTime;
        this.toDate = toDateWithTime;
      }
    }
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
            const result = date >= from.getTime() && date <= to.getTime();
            console.log('Lọc ngày:', { datePayment: item.datePayment, from, to, result });
            return result;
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
            const s = time.getSeconds().toString().padStart(2, '0');
            const t = `${h}:${m}:${s}`;
            let result = false;
            if (this.fromTime <= this.toTime) {
              // Bình thường: trong khoảng
              result = t >= this.fromTime && t <= this.toTime;
            } else {
              // Ca đêm: lớn hơn fromTime hoặc nhỏ hơn toTime
              result = t >= this.fromTime || t <= this.toTime;
            }
            console.log('Lọc giờ:', { timePayment: item.timePayment, t, fromTime: this.fromTime, toTime: this.toTime, result });
            return result;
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
    this.fromTime = '';
    this.toTime = '';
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
    // Reset các trường filter trong invoiceList nếu có
    this.invoiceList = {
      ...this.invoiceList,
      paymentId: null,
      customerName: '',
      roomNoFilter: '',
      invoiceNumberFilter: '',
      guestResIdFilter: '',
      arrivalDateFrom: null,
      arrivalDateTo: null
    };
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
    console.log('onRowSelectionChanged event:', e);
    if (e && e.selectedRowsData && e.selectedRowsData.length > 0) {
      this.selectedRowKey = e.selectedRowsData[0];
      console.log('selectedRowKey set:', this.selectedRowKey);
    } else {
      this.selectedRowKey = null;
      console.log('selectedRowKey cleared');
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
    this.routerService.back();
  }
  onTimeTextBoxChanged(e: any, control: 'fromTime' | 'toTime') {
    let value = e?.value ?? '';

    // Nếu nhập đúng 6 số thì tự động thêm dấu :
    if (/^\d{6}$/.test(value)) {
      value = `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4)}`;
    }

    // Gán lại giá trị sau format
    this[control] = value;

    // Kiểm tra hợp lệ: đúng định dạng HH:mm:ss
    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
      const [hh, mm, ss] = value.split(':').map(Number);
      const isValid = hh >= 0 && hh < 24 && mm >= 0 && mm < 60 && ss >= 0 && ss < 60;

      if (!isValid) {
        // ❌ Không hợp lệ → reset input
        this[control] = '';

        // Nếu dùng ViewChild thì reset luôn input trên giao diện:
        if (control === 'fromTime') {
          this.fromTimeBoxRef?.instance?.option('value', '');
        } else {
          this.toTimeBoxRef?.instance?.option('value', '');
        }

        console.warn('Thời gian không hợp lệ:', value);
      }

      // ✅ Nếu hợp lệ → giữ nguyên (không làm gì)
    }
  }


  goToDepositPaymentListPage() {
    // Lưu trạng thái filter, tab, scroll, v.v. trước khi chuyển trang
    sessionStorage.setItem('cashier-session', JSON.stringify({
      fromDate: this.fromDate,
      toDate: this.toDate,
      fromTime: this.fromTime,
      toTime: this.toTime,
      filter: this.invoiceList,
      scroll: window.scrollY
    }));
    this.router.navigate(['/dashboard/cashier-management/deposit-payment']);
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

  // Thành tiền = amount + depositAmount
  calculateTotalAmount = (rowData: any) => {
    return (Number(rowData.amount) || 0) + (Number(rowData.depositAmount) || 0);
  };

  // Tổng tiền = (amount + depositAmount) + discount
  calculateGrandTotal = (rowData: any) => {
    return this.calculateTotalAmount(rowData) + (Number(rowData.discount) || 0);
  };

  openBreakfastPopup() {
    this.breakfastPopupVisible = true;
    // Khởi tạo dữ liệu mẫu nếu cần
    this.breakfastData = {
      date: new Date(),
      creator: '',
      currency: 'VND',
      price: 0,
      expectedCount: 0,
      actualCount: 0,
      extraCount: 0,
      note: '',
      tableData: []
    };
  }
  // Hiển thị popup phiếu đặt cọc khi click chuột phải vào dòng hóa đơn
  onRowRightClick(e: any) {
    if (e && e.data) {
      this.selectedRowKey = e.data;
      this.openDepositPaymentListForInvoice(e.data);
    }
  }

  // Lấy danh sách phiếu đặt cọc cho hóa đơn được chọn
  openDepositPaymentListForInvoice(invoice: any) {
    // TODO: Gọi API lấy danh sách phiếu đặt cọc theo invoice nếu cần
    // Hiện tại dùng dữ liệu mẫu
    this.depositPaymentListData = [
      {
        user: invoice.staffName || 'LETAN',
        so: invoice.depositId || '',
        ngay: invoice.datePayment ? (new Date(invoice.datePayment)).toLocaleDateString('vi-VN') : '',
        gio: invoice.timePayment ? (new Date(invoice.timePayment)).toLocaleTimeString('vi-VN') : '',
        resCode: invoice.guestResId || invoice.resCode || '',
        soPhong: invoice.roomNo || '',
        ngayDenDi: invoice.stayPeriod || '',
        tenKhach: invoice.customerName || '',
        congTy: invoice.company || '',
        tongTien: invoice.depositAmount || 0,
        doiTru: '',
        phuongThuc: this.getPaymentMethod(invoice),
        kichHoat: true,
        soHoaDon: invoice.invoiceNumber || '',
        ngayHoaDi: '',
        tienTe: this.getCurrencyCode(invoice),
        ghiChu: invoice.note || ''
      }
    ];
    this.depositPaymentListTotalVND = this.depositPaymentListData.reduce((sum, item) => sum + (item.tongTien || 0), 0);
    this.depositPaymentListVisible = true;
  }

}
