// ...imports...
import { Component, Input, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { PackagesService } from 'src/app/_services/packages.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';
import { AccountPaymentInfo } from 'src/app/model/AccountPaymentInfo';
import { TblCreditCard } from 'src/app/model/TblCreditCard';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblGuestInvoice } from 'src/app/model/TblGuestInvoice';
import { TblGuestInvoiceDetail } from 'src/app/model/TblGuestInvoiceDetail';
import { TblPaymentDetail } from 'src/app/model/tblPaymentDetail';
import { TblPackages } from 'src/app/model/tblPackages';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';
import Swal from 'sweetalert2';
import { InvoicePrintComponent } from './invoice-print/invoice-print.component';
import { MatDialog } from '@angular/material/dialog';
import { TblCompanies } from 'src/app/model/TblCompanies';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { forkJoin } from 'rxjs';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
import { CheckoutService } from 'src/app/_services/checkout.service';
@Component({
  selector: 'app-account-payment',
  templateUrl: './account-payment.component.html',
  styleUrls: ['./account-payment.component.scss'],
})
export class AccountPaymentComponent implements OnInit {
  // Chuyển đổi giây sang chuỗi HH:mm:ss
  secondsToTimeString(seconds: number | string): string {
    const sec = Number(seconds);
    if (isNaN(sec)) return '';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
      2,
      '0'
    )}:${String(secs).padStart(2, '0')}`;
  }

  resCode: string | null = null;
  previousPage: string | null = null;
  confirmPaymentVisible = false;
  private lastPaymentRowsSelection: number[] = [];
  selectedDepositRowKeys: any[] = [];
  selectedDepositAmount = 0;
  // Danh sách khách hàng và nhân viên thu ngân
  isRackRatePopupVisible = false;
  isRoomChargeGrouped: boolean = false;
  selectedInvoiceNumber: string | null = null;
  originalDataGridSource: any[] = [];
  originalRoomChargeRows: any[] = [];
  rackRateDialogData: any = {};
  selectedPackageData: any = {};
  selectedReservation: any;
  showInvoice = false;
  // Print preview zoom state
  previewZoom = 1;
  // Report viewer state
  totalPages = 1;
  currentPageIndex = 0;
  private _previewViewMode: 'single' | 'all' = 'single';
  // View fit mode for responsive zoom
  previewFitMode: 'none' | 'width' | 'page' = 'none';
  isPrintingMode = false;
  currentDate: Date = new Date();
  currentTime: string = '';
  selectedRowKeys: any[] = [];
  isServicePopupVisible = false;
  isPaymentExtensionVisible = false;
  dataCurrency: TblCurrency[] = [];
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  isPrintOptionsVisible = false;
  dataGridSource: any[] = [];
  paymentDetailList: TblPaymentDetail[] = [];
  dataDeposit: any[] = [];
  printOptions = {
    invoice: false,
    details: false,
    roomGroup: false,
    groupByService: false,
    multiCurrency: false,
  };
  paymentForm: FormGroup;
  selectedInvoiceType: string = 'Normal'; // hoặc 'VAT' nếu muốn mặc định
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataCompanies: { id: number | undefined; name: string | undefined }[] = [];
  selectedPaymentType: number | null = null;
  selectedCreditCard: boolean = false;
  invoiceData: any;
  invoicePayment: any;
  invoiceDeposit: any;
  invoiceListByNumber: any[] = [];
  selectedInvoiceRowKeys: any[] = [];
  invoiceDataGrouped: any;
  isMultiCurrencyChecked: boolean = false;
  paymentRows: any[] = [];
  invoiceNumber: string = '';
  // ==== ChangeRoomPrice (đổi giá phòng khách đoàn) ====
  isOpenChangePrice: boolean = false;
  roomPriceData: any;
  // Callback reload sau khi đổi giá
  khoiTao = () => {
    if (this.isGroupMode && this.groupResId) {
      this.loadGroupAccountPayment(this.groupResId);
    } else if (this.selectedReservation?.resCode) {
      this.processDataGridSource();
    }
  };

  // ==== Group payment context fields ====
  isGroupMode: boolean = false; // đang ở chế độ thanh toán đoàn
  groupResId: number | null = null; // group reservation id
  groupData: any = null; // thông tin groupData
  groupsInfo: any = null; // thông tin groupsInfo
  groupAccountPaymentRaw: any = null; // dữ liệu thô API group-account-payment

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private reservationService: ReservationsService,
    private packageService: PackagesService,
    private guestInvoiceService: GuestInvoiceService,
    private dialog: MatDialog,
    private reservationsService: ReservationsService,
    private route: ActivatedRoute,
    private groupReservationsService: GroupReservationsService,
    private checkoutService: CheckoutService,
    private routerService: RouterService
  ) {
    this.paymentForm = this.fb.group({
      datePayment: [''],
      timePayment: [''],
      paymentId: [null],
      cashierId: [null],
      guestId: [null],
      companyId: [null],
      creditCardId: [null],
      deptorId: [null],
      cardNumber: [''],
      expireDate: [null],
      cvv: [''],
      amount: [null],
      exchangeRate: [null],
      currencyId: [null],
      note: [''],
    });
  }

  // ResCode hiển thị: nếu ở chế độ group thì ưu tiên mã đoàn
  get displayResCode(): any {
    if (this.isGroupMode) {
      const groupCode =
        this.groupsInfo?.resCode ??
        this.groupsInfo?.groupResCode ??
        this.groupData?.resCode ??
        this.groupData?.groupResCode ??
        this.groupResId;
      return groupCode ?? this.selectedReservation?.resCode ?? '';
    }
    return this.selectedReservation?.resCode ?? '';
  }
  ngOnInit(): void {
    this.initGroupContext();
    if (this.isGroupMode && this.groupResId) {
      this.loadGroupAccountPayment(this.groupResId);
    }
    // Log kiểm tra tên và địa chỉ khách hàng
    console.log('Tên khách hàng:', this.selectedReservation?.guestFirstName);
    console.log('Địa chỉ khách hàng:', this.selectedReservation?.address);
    const his = sessionStorage.getItem('his');
    this.previousPage = his;
    this.currentDate = new Date();
    this.currentTime = this.getCurrentTime();
    this.guestInvoiceService.getMaxInvoice().subscribe(
      (max: string) => {
        const maxNumber = Number(max) || 0;
        this.invoiceNumber = String(maxNumber + 1).padStart(6, '0');
      },
      (err) => {
        console.error('Lỗi khi lấy max invoice:', err);
        this.invoiceNumber = '000001';
      }
    );

    // Lấy resCode từ route param (giải mã Base64)
    this.route.paramMap.subscribe((params) => {
      const resCodeParam = params.get('guestResId');
      if (resCodeParam) {
        // Nếu có tham số trên route, chỉ thoát chế độ đoàn khi Ý ĐỊNH ĐIỀU HƯỚNG là KHÁCH LẺ
        // (không phải khi bấm "Thanh toán đoàn" vì route vẫn chứa guestResId)
        let wantsGroup = false;
        try {
          const st =
            this.router.getCurrentNavigation()?.extras?.state ||
            (history && (history as any).state) ||
            null;
          wantsGroup = !!(st && st.mode === 'group');
        } catch { }
        if (this.isGroupMode && !wantsGroup) {
          this.exitGroupMode(
            '[ROUTE] guestResId detected (single intent) → switch to single'
          );
        }
        let resCode = resCodeParam;
        try {
          resCode = atob(resCodeParam);
        } catch (e) {
          // Nếu không phải base64 thì giữ nguyên
        }
        const resCodeNum = Number(resCode);
        this.reservationsService.getReservationByResCode(resCodeNum).subscribe({
          next: (reservation) => {
            console.log('API trả về reservation:', reservation);
            this.selectedReservation = reservation?.reservation;
            // Nếu có danh sách guests thì lấy tên và địa chỉ khách
            if (reservation?.guests && reservation.guests.length > 0) {
              // Nếu có guestId thì ưu tiên lấy đúng khách
              let guest = reservation.guests[0];
              if (this.selectedReservation?.guestId) {
                const found = reservation.guests.find(
                  (g) => g.id === this.selectedReservation.guestId
                );
                if (found) guest = found;
              }
              this.selectedReservation.guestFirstName = guest.firstName;
              this.selectedReservation.address = guest.address;
              this.selectedReservation.gender = guest.gender;
            }
            console.log(
              'selectedReservation sau khi gán:',
              this.selectedReservation
            );
            // Chuyển đổi arrivalTime, departureTime nếu có
            if (this.selectedReservation) {
              if (this.selectedReservation.arrivalTime != null) {
                this.selectedReservation.arrivalTime = this.secondsToTimeString(
                  this.selectedReservation.arrivalTime
                );
              }
              if (this.selectedReservation.departureTime != null) {
                this.selectedReservation.departureTime =
                  this.secondsToTimeString(
                    this.selectedReservation.departureTime
                  );
              }
            }
            // Sau khi có selectedReservation, load các dữ liệu liên quan
            if (this.selectedReservation?.resCode) {
              this.loadInvoicesByNumber(this.selectedReservation.resCode);
              this.loadPaymentDetailByResId(this.selectedReservation.resCode);
            }
            this.loadPaymentOption();
            this.loadCurrency();
            this.loadCredit();
            this.loadCompanies();
            this.loadPackages();
          },
          error: (err) => {
            console.error('Lỗi khi lấy reservation:', err);
          },
        });
      }
    });
  }

  // === Exit group-mode explicitly and return to single reservation flow ===
  exitGroupMode(reason?: string) {
    try {
      sessionStorage.removeItem('groupPaymentContext');
    } catch { }
    this.isGroupMode = false;
    this.groupResId = null;
    console.log('%c[GROUP PAYMENT] EXIT GROUP MODE', 'color:#e91e63', { reason });
    // If we already have a selectedReservation (from route) then rebuild single grid
    if (this.selectedReservation?.resCode) {
      this.processDataGridSource();
    }
  }

  // ========== Keyboard shortcuts for professional viewer ==========
  @HostListener('window:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent) {
    if (!this.showInvoice) return;
    const ctrlOrMeta = e.ctrlKey || (e as any).metaKey;
    const key = e.key;

    // Navigation
    if (key === 'PageDown' || key === 'ArrowRight') {
      this.nextPage();
      e.preventDefault();
      return;
    }
    if (key === 'PageUp' || key === 'ArrowLeft') {
      this.prevPage();
      e.preventDefault();
      return;
    }
    if (key === 'Home') {
      this.firstPage();
      e.preventDefault();
      return;
    }
    if (key === 'End') {
      this.lastPage();
      e.preventDefault();
      return;
    }

    // Zoom controls
    if (ctrlOrMeta && (key === '+' || key === '=')) {
      this.zoomIn();
      e.preventDefault();
      return;
    }
    if (ctrlOrMeta && key === '-') {
      this.zoomOut();
      e.preventDefault();
      return;
    }
    if (ctrlOrMeta && key === '0') {
      this.resetZoom();
      e.preventDefault();
      return;
    }

    // Fit modes
    if (key.toLowerCase() === 'w') {
      this.fitWidth();
      e.preventDefault();
      return;
    }
    if (key.toLowerCase() === 'f') {
      this.fitPage();
      e.preventDefault();
      return;
    }

    // Print and close
    if (ctrlOrMeta && key.toLowerCase() === 'p') {
      this.doNativePrint();
      e.preventDefault();
      return;
    }
    if (key === 'Escape') {
      this.closePrintPreview();
      e.preventDefault();
      return;
    }
  }

  // Recompute fit zoom when resizing the window
  @HostListener('window:resize')
  onWindowResize() {
    if (!this.showInvoice) return;
    if (this.previewFitMode === 'width') this.fitWidth();
    if (this.previewFitMode === 'page') this.fitPage();
  }

  // Ensure printing mode resets when print dialog closes
  @HostListener('window:afterprint')
  onAfterPrint() {
    this.isPrintingMode = false;
  }

  // ================== GROUP PAYMENT SUPPORT ==================
  private initGroupContext(): void {
    // 1. Ưu tiên router state
    let state: any = null;
    try {
      state =
        this.router.getCurrentNavigation()?.extras?.state ||
        history.state ||
        null;
    } catch { }
    if (state) {
      const intendGroup = state.mode === 'group';
      if (intendGroup) {
        if (state.groupResId) this.groupResId = Number(state.groupResId);
        if (state.groupData) this.groupData = state.groupData;
        if (state.groupsInfo) this.groupsInfo = state.groupsInfo;
      }
    }

    // 2. sessionStorage (legacy)
    if (!this.groupResId) {
      const ss = sessionStorage.getItem('groupResId');
      if (ss) this.groupResId = Number(ss);
    }
    // 3. sessionStorage (context object) — không dùng localStorage để tránh dính tab khác
    if (!this.groupResId || !this.groupData || !this.groupsInfo) {
      try {
        const rawSS = sessionStorage.getItem('groupPaymentContext');
        if (rawSS) {
          const parsed = JSON.parse(rawSS);
          if (!this.groupResId && parsed.groupResId)
            this.groupResId = Number(parsed.groupResId);
          if (!this.groupData && parsed.groupData)
            this.groupData = parsed.groupData;
          if (!this.groupsInfo && parsed.groupsInfo)
            this.groupsInfo = parsed.groupsInfo;
        }
      } catch (e) {
        console.warn('[GROUP PAYMENT] Parse sessionStorage lỗi:', e);
      }
    }

    this.isGroupMode = !!(this.groupResId && this.groupResId > 0);
    console.log(
      '%c[GROUP PAYMENT] DETECT CONTEXT',
      'color:#1976d2;font-weight:bold;',
      {
        groupResId: this.groupResId,
        isGroupMode: this.isGroupMode,
        groupData: this.groupData,
        groupsInfo: this.groupsInfo,
      }
    );

    // Lưu context vào sessionStorage để F5 trong cùng tab vẫn còn — không lưu localStorage
    if (this.isGroupMode) {
      try {
        sessionStorage.setItem(
          'groupPaymentContext',
          JSON.stringify({
            groupResId: this.groupResId,
            groupData: this.groupData,
            groupsInfo: this.groupsInfo,
            updatedAt: Date.now(),
          })
        );
      } catch { }
    }
  }

  // ================== CHECKOUT FROM ACCOUNT PAYMENT ==================
  async onCheckoutClick() {
    try {
      const resId = Number(this.selectedReservation?.resCode || this.selectedReservation?.id);
      if (!resId) {
        await Swal.fire({
          icon: 'info',
          title: 'Thiếu thông tin',
          text: 'Không xác định được resId để trả phòng.'
        });
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận trả phòng',
        text: `Bạn có chắc muốn trả phòng (resCode=${resId}) không?`,
        showCancelButton: true,
        confirmButtonText: 'Trả phòng',
        cancelButtonText: 'Huỷ'
      });
      if (!confirm.isConfirmed) return;

      this.checkoutService.checkoutReservation(resId).subscribe({
        next: async (resp: any) => {
          const msg = resp?.message || 'Checkout thành công.';
          await Swal.fire({ icon: 'success', title: 'Thành công', text: msg });
          // Sau checkout, quay về dashboard hoặc reload dữ liệu nếu cần
          this.goToDashboard();
        },
        error: async (err: any) => {
          const status = err?.status;
          const message = err?.error?.message || err?.message || 'Checkout thất bại.';
          if (status === 409) {
            await Swal.fire({ icon: 'warning', title: 'Không thể trả phòng', text: message });
          } else {
            await Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
          }
        }
      });
    } catch (e) {
      console.error('onCheckoutClick error:', e);
      await Swal.fire({ icon: 'error', title: 'Lỗi', text: 'Có lỗi xảy ra khi trả phòng.' });
    }
  }

  private loadGroupAccountPayment(groupId: number): void {
    console.log(
      '[GROUP PAYMENT] Gọi API group-account-payment với groupId =',
      groupId
    );
    this.groupReservationsService.getAccountPaymentByGroup(groupId).subscribe({
      next: (data) => {
        this.groupAccountPaymentRaw = data;
        console.log(
          '%c[GROUP PAYMENT] RAW API DATA',
          'color:green;font-weight:bold;',
          data
        );
        // Nếu đã có packages thì build ngay, nếu chưa sẽ build khi loadPackages xong
        if (
          this.isGroupMode &&
          this.dataPackages &&
          this.dataPackages.length > 0
        ) {
          this.buildGroupDataGrid(this.groupAccountPaymentRaw);
        }
        // Hiển thị quick summary nếu có cấu trúc quen thuộc
        try {
          const summary = {
            totalRooms: Array.isArray(data)
              ? data.length
              : data?.rooms?.length || data?.roomList?.length || null,
            totalRackRate:
              data?.rackrate?.length || data?.rackRateList?.length || null,
            totalPackages:
              data?.packages?.length || data?.packageList?.length || null,
            totalDeposit:
              data?.deposit?.reduce(
                (s: number, d: any) => s + (d.amount || 0),
                0
              ) || 0,
          };
          console.log(
            '%c[GROUP PAYMENT] SUMMARY',
            'color:#009688;font-weight:bold;',
            summary
          );
        } catch (e) {
          console.warn('[GROUP PAYMENT] Không thể tạo summary:', e);
        }
      },
      error: (err) => {
        console.error(
          '[GROUP PAYMENT] Lỗi gọi API group-account-payment:',
          err
        );
      },
    });
  }
  // ===========================================================
  loadPaymentDetailByResId(resCode: number) {
    this.guestInvoiceService.getPaymentDetailByResId(resCode).subscribe({
      next: (data) => {
        this.paymentDetailList = data.map((item) => {
          const matchedInvoice = this.invoiceListByNumber.find(
            (inv) => inv.id === item.invoiceId
          );

          return {
            ...item,
            datePayment:
              typeof item.datePayment === 'number'
                ? new Date(item.datePayment)
                : item.datePayment,
            method:
              this.dataPayment.find((p) => p.id === item.paymentId)?.name || '',
            currency:
              this.dataCurrency.find((c) => c.id === item.currencyId)?.code ||
              '',
            invoiceNumber: matchedInvoice?.soHoaDon || '',
          };
        });
      },
      error: (err) => {
        console.error('Lỗi khi lấy danh sách thanh toán cũ:', err);
      },
    });
  }

  loadInvoicesByNumber(guestResId: number): void {
    this.guestInvoiceService.getInvoicesByResId(guestResId).subscribe({
      next: (data) => {
        console.log('guestResId', guestResId);
        console.log('Danh sách hóa đơn:', data);

        if (data && data.length > 0) {
          // ✅ Nhóm theo invoiceNumber
          const grouped = data.reduce((acc: any, invoice) => {
            const key = invoice.invoiceNumber;
            if (!acc[key]) {
              acc[key] = [];
            }
            acc[key].push(invoice);
            return acc;
          }, {});

          // ✅ Tạo danh sách hiển thị
          this.invoiceListByNumber = Object.keys(grouped).map(
            (invoiceNumber) => {
              const invoices = grouped[invoiceNumber];
              const totalAmount = invoices.reduce(
                (sum: number, inv: any) =>
                  sum + (inv.amount - inv.discount || 0),
                0
              );

              return {
                id: invoices[0].id,
                soHoaDon: invoiceNumber,
                ngay: invoices[0].datePayment,
                tongTien: totalAmount,
                tienTe: invoices[0].currencyId === 1 ? 'USD' : 'VND',
                ghiChu: invoices[0].note || '',
              };
            }
          );
        } else {
          this.invoiceListByNumber = [];
        }
      },
      error: (err) => {
        console.error('Lỗi khi load danh sách hóa đơn theo guestResId:', err);
      },
    });
  }

  get allPayments(): any[] {
    return [...(this.paymentDetailList || []), ...(this.paymentRows || [])];
  }

  onPaymentTypeChanged(e: any): void {
    this.selectedPaymentType = e.value;

    // Nếu chọn loại thẻ (id === 9), bật flag để hiển thị ô nhập thêm
    this.selectedCreditCard = this.selectedPaymentType === 9;

    if (!this.selectedCreditCard) {
      this.paymentForm.patchValue({
        creditCardId: null,
        cardNumber: '',
        expireDate: null,
        cvv: '',
      });
    }
  }

  onCreditCardSelected(e: any): void {
    // Bạn có thể xử lý thêm ở đây nếu cần
  }
  submitPrint() {
    console.log('Lựa chọn in:', this.printOptions);
    this.isPrintOptionsVisible = false;

    // Gọi hàm xử lý in thật sự tại đây
  }
  loadCurrency(): void {
    this.reservationService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        this.dataCurrency = data;
        // Nếu đang ở chế độ đoàn và đã có dữ liệu thô, rebuild để cập nhật mã tiền tệ/nhãn phòng
        if (this.isGroupMode && this.groupAccountPaymentRaw) {
          this.buildGroupDataGrid(this.groupAccountPaymentRaw);
        }
      },
      (error: any) => {
        console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }

  /**
   * Lấy tỉ giá USD -> VND (giả sử code USD là 'USD', VND là 'VND')
   */
  getUsdToVndRate(): number | null {
    const usd = this.dataCurrency.find((c) => c.code === 'USD');
    const vnd = this.dataCurrency.find((c) => c.code === 'VND');
    if (usd && vnd && usd.exchangeRate && vnd.exchangeRate) {
      // Nếu USD là 1, VND là 24000 => 1 USD = 24000 VND
      // Nếu exchangeRate là số tiền quy đổi ra VND
      return vnd.exchangeRate / usd.exchangeRate;
    }
    return null;
  }
  loadPackages(): void {
    this.packageService.getPackages().subscribe(
      (data: TblPackages[]) => {
        this.dataPackages = data.map((source) => ({
          id: Number(source.id),
          name: source.name,
        }));
        // Sau khi có danh sách tên dịch vụ:
        if (this.isGroupMode) {
          // Rebuild group grid để gắn tên gói dịch vụ chuẩn
          if (this.groupAccountPaymentRaw) {
            this.buildGroupDataGrid(this.groupAccountPaymentRaw);
          }
        } else {
          this.processDataGridSource();
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu dịch vụ:', error);
      }
    );
  }
  loadCredit(): void {
    this.reservationService.getCredit().subscribe(
      (data: TblCreditCard[]) => {
        this.dataCredit = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log('Danh sách thẻ tín dụng:', this.dataCredit);

        // ✅ Gán selectedCreditCard sau khi load xong danh sách thẻ
        const creditCardId = this.paymentForm.get('creditCardId')?.value;
        if (creditCardId) {
          this.selectedCreditCard = creditCardId;
        }
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách thẻ tín dụng:', error);
      }
    );
  }
  loadCompanies(): void {
    this.reservationsService.getCompanies().subscribe(
      (data: TblCompanies[]) => {
        this.dataCompanies = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
      }
    );
  }
  loadPaymentOption(): void {
    this.reservationService.getPayment().subscribe(
      (data: TblPaymentOptions[]) => {
        this.dataPayment = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log('Phương thức thanh toán:', this.dataPayment);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  getCurrentTime(): string {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }
  getCompanyName(companyId: number): string {
    const found = this.dataCompanies.find((c) => c.id === companyId);
    return found && found.name ? found.name : '';
  }
  processDataGridSource(): void {
    if (this.isGroupMode) {
      // Ở chế độ thanh toán đoàn không dùng hàm đơn phòng này
      return;
    }
    const resCode = this.selectedReservation?.resCode;
    const roomNo = this.selectedReservation?.roomNo ?? '---';

    if (!resCode || !this.dataPackages.length) return;

    this.reservationService.getAccountPayment(resCode).subscribe(
      (data: AccountPaymentInfo) => {
        const rackrates = data.rackrate.map((r, index) => ({
          stt: index + 1,
          id: r.id,
          date: r.nightDate,
          paid: r.paid && r.paid > 0 ? r.paid - (r.discount || 0) : r.paid || 0,
          discount: r.discount,
          soHoaDon: r.invoiceId || '',
          amount: r.nightRate || 0,
          currency: this.getCurrencyCodeById(r.currencyId),
          ghiChu: '',
          service: `${roomNo}: Tiền phòng / Room charge`,
          balance: this.calculateBalance({
            amount: r.nightRate,
            discount: r.discount,
            paid:
              r.paid && r.paid > 0 ? r.paid - (r.discount || 0) : r.paid || 0,
          }),
          sourceType: 'TblRackRate',
          guestInvoiceId: null,
        }));

        const deposits = data.deposit.map((d, index) => ({
          stt: rackrates.length + index + 1,
          id: d.id,
          date: d.depositDate,
          linkInvoiceId: d.linkInvoiceId || null,
          depositNumber: d.depositNumber,
          amount: d.amount || 0,
          currency: this.getCurrencyCodeById(d.currencyId),
          ghiChu: 'Tiền đặt cọc',
          service: `${roomNo}: Đặt cọc`,
          sourceType: 'TblDepositPayment',
        }));

        const packages = data.packages.map((p, index) => {
          const packageName =
            this.dataPackages.find((dp) => dp.id === p.packageId)?.name ||
            'Dịch vụ khác';
          return {
            stt: rackrates.length + deposits.length + index + 1,
            id: p.id,
            date: p.vDate,
            soHoaDon: '',
            paid:
              p.totalDue && p.totalDue > 0
                ? p.totalDue - (p.discount || 0)
                : p.totalDue || 0,
            amount: p.amount || 0,
            discount: p.discount || 0,
            currency: this.getCurrencyCodeById(p.currencyId),
            ghiChu: p.note || '',
            service: `${roomNo}: ${packageName}`,
            balance: this.calculateBalance({
              amount: p.amount,
              discount: p.discount,
              paid: p.totalDue,
            }),
            sourceType: 'TblGuestPackage',
            guestInvoiceId: null,
          };
        });
        if (data.link) {
          this.paymentForm.patchValue({
            datePayment: data.link.datePayment || '',
            timePayment: data.link.timePayment || '',
            paymentId: data.link.paymentId || null,
            cashierId: data.link.cashierId || null,
            guestId: data.link.guestId || null,
            companyId: data.link.companyId || null,
            creditCardId: data.link.creditCardId || null,
            deptorId: data.link.deptorId || null,
            cardNumber: data.link.cardNumber || '',
            expireDate: data.link.expiredDate || null,
            cvv: data.link.cvv || '',
            amount: data.link.amount || null,
            exchangeRate: data.link.exchangeRate || null,
            currencyId: data.link.currencyId || null,
            note: data.link.note || '',
          });
        }
        this.dataDeposit = deposits;
        this.dataGridSource = [...rackrates, ...packages];
        this.originalDataGridSource = [...this.dataGridSource];
        const itemIds = this.dataGridSource.map((item) => item.id);
        const tableNames = this.dataGridSource.map((item) => item.sourceType);
        console.log('datadeposit', this.dataDeposit);
        this.guestInvoiceService
          .indByItemIdsAndTableNames(itemIds, tableNames)
          .subscribe((details) => {
            this.dataGridSource.forEach((item) => {
              const found = details.find(
                (d) => d.itemId === item.id && d.tableName === item.sourceType
              );
              if (found) {
                item.invoiceDetailId = found.id;
                item.guestInvoiceId = found.guestInvoiceId;
                item.completed = found.completed || 0;
              }
            });
            this.selectedRowKeys = this.dataGridSource.map((item) => item.id);
            console.log(
              '✅ DataGridSource sau khi gán guestInvoiceId:',
              this.dataGridSource
            );
          });
        // ✅ Auto select các dòng có balance = 0
        this.selectedRowKeys = this.dataGridSource
          .filter((item) => item.balance === 0)
          .map((item) => item.id);
        this.selectedDepositRowKeys = this.dataDeposit
          .filter((row) => row.linkInvoiceId != null)
          .map((row) => row.id);
        console.log('data', this.dataGridSource);
      },
      (error) => {
        console.error('Lỗi khi load account payment:', error);
      }
    );
  }

  // ================== GROUP MODE DATA BUILD ==================
  private buildGroupDataGrid(groupArray: any[]): void {
    if (!Array.isArray(groupArray)) {
      console.warn(
        '[GROUP PAYMENT] buildGroupDataGrid: dữ liệu không phải mảng'
      );
      return;
    }
    const getRoomLabel = (entry: any, res: any, item?: any): string => {
      const fromEntry =
        entry?.room?.roomNo || entry?.room?.code || entry?.room?.roomCode;
      const fromRes = res?.roomNo || res?.roomCode || res?.roomId;
      const fromItem =
        item?.roomNo ||
        item?.roomCode ||
        item?.room?.roomNo ||
        item?.room?.code;
      const label = fromEntry || fromRes || fromItem;
      if (!label) {
        console.warn('[GROUP PAYMENT] Missing room label for item', {
          entry,
          res,
          item,
        });
      }
      return label || '---';
    };
    const rackratesCombined: any[] = [];
    const depositsCombined: any[] = [];
    const packagesCombined: any[] = [];
    let sttCounter = 1;

    groupArray.forEach((entry: any) => {
      const res = entry?.reservation || {};
      const baseRoom = getRoomLabel(entry, res);
      const resCode = res.resCode || res.id || 0;
      const rackList = entry.rackrate || entry.rackRateList || [];
      const packageList = entry.packages || entry.packageList || [];
      const depositList = entry.deposit || entry.depositList || [];

      // In group mode, only take rackrates from reservations whose tranToId matches the reservation's own groupResId
      let rackListToUse = rackList;
      try {
        // Chỉ kiểm tra với groupResId của chính reservation
        const resGroupResId = res?.groupResId ?? null;
        if (this.isGroupMode && resGroupResId != null) {
          const tranToId =
            res?.tranToId ?? res?.tranToID ?? res?.transferToId ?? null;
          const match =
            tranToId != null && Number(tranToId) === Number(resGroupResId);
          console.log('[GROUP PAYMENT] tranToId vs groupResId', {
            resCode,
            tranToId,
            groupResId: resGroupResId,
            match,
          });
          if (!match) {
            rackListToUse = [];
          }
        }
      } catch {
        // if anything goes wrong, fallback to original rackList
        rackListToUse = rackList;
      }

      // Rackrates
      rackListToUse.forEach((r: any) => {
        const roomNo = getRoomLabel(entry, res, r);
        const paidVal =
          r.paid && r.paid > 0 ? r.paid - (r.discount || 0) : r.paid || 0;
        rackratesCombined.push({
          stt: sttCounter++,
          id: r.id,
          date: r.nightDate,
          paid: paidVal,
          discount: r.discount,
          soHoaDon: r.invoiceId || '',
          amount: r.nightRate || 0,
          currency: this.getCurrencyCodeById(r.currencyId),
          ghiChu: '',
          service: `${roomNo || baseRoom}: Tiền phòng / Room charge`,
          balance: this.calculateBalance({
            amount: r.nightRate,
            discount: r.discount,
            paid: paidVal,
          }),
          sourceType: 'TblRackRate',
          guestInvoiceId: null,
          resCode: resCode,
          roomNo: roomNo || baseRoom,
        });
      });

      // Deposits
      depositList.forEach((d: any) => {
        const roomNo = getRoomLabel(entry, res, d);
        depositsCombined.push({
          stt: sttCounter++,
          id: d.id,
          date: d.depositDate,
          linkInvoiceId: d.linkInvoiceId || null,
          depositNumber: d.depositNumber,
          amount: d.amount || 0,
          currency: this.getCurrencyCodeById(d.currencyId),
          ghiChu: 'Tiền đặt cọc',
          service: `${roomNo || baseRoom}: Đặt cọc`,
          sourceType: 'TblDepositPayment',
          resCode: resCode,
          roomNo: roomNo || baseRoom,
        });
      });

      // Packages: chỉ lấy khi tranToId của reservation khớp groupResId; nếu item có tranToId thì cũng phải khớp
      let packageListToUse = packageList;
      try {
        const resGroupResId = res?.groupResId ?? null;
        if (this.isGroupMode && resGroupResId != null) {
          const tranToId =
            res?.tranToId ?? res?.tranToID ?? res?.transferToId ?? null;
          const matchRes =
            tranToId != null && Number(tranToId) === Number(resGroupResId);
          if (!matchRes) {
            packageListToUse = [];
          } else {
            packageListToUse = packageList.filter((p: any) => {
              const itemTran =
                p?.tranToId ?? p?.tranToID ?? p?.transferToId ?? tranToId;
              return (
                itemTran != null && Number(itemTran) === Number(resGroupResId)
              );
            });
          }
          console.log('[GROUP PAYMENT] package tranToId vs groupResId', {
            resCode,
            tranToId,
            groupResId: resGroupResId,
            count: packageListToUse.length,
          });
        }
      } catch {
        packageListToUse = packageList;
      }

      packageListToUse.forEach((p: any) => {
        const roomNo = getRoomLabel(entry, res, p);
        const packageName =
          this.dataPackages.find((dp) => dp.id === p.packageId)?.name ||
          'Dịch vụ khác';
        const paidVal =
          p.totalDue && p.totalDue > 0
            ? p.totalDue - (p.discount || 0)
            : p.totalDue || 0;
        packagesCombined.push({
          stt: sttCounter++,
          id: p.id,
          date: p.vDate,
          soHoaDon: '',
          paid: paidVal,
          amount: p.amount || 0,
          discount: p.discount || 0,
          currency: this.getCurrencyCodeById(p.currencyId),
          ghiChu: p.note || '',
          service: `${roomNo || baseRoom}: ${packageName}`,
          balance: this.calculateBalance({
            amount: p.amount,
            discount: p.discount,
            paid: p.totalDue,
          }),
          sourceType: 'TblGuestPackage',
          guestInvoiceId: null,
          resCode: resCode,
          roomNo: roomNo || baseRoom,
          packageId: p.packageId,
        });
      });
    });

    // Gộp dữ liệu chính (không đưa deposit vào dataGridSource chính giống chế độ đơn)
    this.dataDeposit = depositsCombined;
    this.dataGridSource = [...rackratesCombined, ...packagesCombined];
    this.originalDataGridSource = [...this.dataGridSource];

    // Auto select balance=0
    this.selectedRowKeys = this.dataGridSource
      .filter((i) => i.balance === 0)
      .map((i) => i.id);
    this.selectedDepositRowKeys = this.dataDeposit
      .filter((d) => d.linkInvoiceId != null)
      .map((d) => d.id);

    console.log(
      '%c[GROUP PAYMENT] ĐÃ BUILD dataGridSource (group)',
      'color:#4caf50;font-weight:bold;',
      {
        rows: this.dataGridSource.length,
        deposits: this.dataDeposit.length,
      }
    );

    // Map invoice detail link nếu cần (gọi API indByItemIdsAndTableNames giống đơn)
    try {
      const itemIds = this.dataGridSource.map((i) => i.id);
      const tableNames = this.dataGridSource.map((i) => i.sourceType);
      this.guestInvoiceService
        .indByItemIdsAndTableNames(itemIds, tableNames)
        .subscribe((details) => {
          this.dataGridSource.forEach((item) => {
            const found = details.find(
              (d: any) =>
                d.itemId === item.id && d.tableName === item.sourceType
            );
            if (found) {
              item.invoiceDetailId = found.id;
              item.guestInvoiceId = found.guestInvoiceId;
              item.completed = found.completed || 0;
            }
          });
        });
    } catch (e) {
      console.warn('[GROUP PAYMENT] Không thể map invoice details:', e);
    }
  }
  // ===========================================================
  onSelectionChanged(e: any) {
    // Dòng có balance = 0 thì luôn giữ selected
    const alwaysSelectedIds = this.dataGridSource
      .filter((row) => row.balance === 0)
      .map((row) => row.id);

    // Gộp lại các id được chọn mới + id phải giữ
    this.selectedRowKeys = Array.from(
      new Set([...e.selectedRowKeys, ...alwaysSelectedIds])
    );
  }
  onCellPrepared(e: any) {
    if (e.rowType === 'data' && e.data.balance === 0) {
      // Áp dụng cho từng cell trong row
      e.cellElement.style.backgroundColor = '#ffffff'; // nền trắng
      e.cellElement.style.color = 'red'; // chữ đỏ
    }
  }
  showInvoiceDetails() {
    if (this.selectedReservation?.resCode && this.selectedInvoiceNumber) {
      this.guestInvoiceService
        .getItemIdsByGuestResIdAndInvoiceNumber(
          this.selectedReservation.resCode,
          this.selectedInvoiceNumber
        )
        .subscribe({
          next: (itemIds: number[]) => {
            this.dataGridSource = this.originalDataGridSource.filter((item) =>
              itemIds.includes(item.id)
            );
          },
          error: (err) => {
            console.error('Lỗi khi lấy itemIds:', err);
          },
        });
    }
  }
  onInvoiceSelectionChanged(e: any) {
    const selectedRow = e.selectedRowsData[0];
    this.selectedInvoiceNumber = selectedRow ? selectedRow.soHoaDon : null;
  }

  // ================== DELETE INVOICE ==================
  async onDeleteInvoiceClick() {
    const idToDelete = this.resolveSelectedInvoiceId();
    if (!idToDelete) {
      await Swal.fire({
        icon: 'info',
        title: 'Chưa chọn hoá đơn',
        text: 'Hãy chọn một hoá đơn ở bảng danh sách phía dưới rồi thử lại.'
      });
      return;
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Xác nhận xoá hoá đơn',
      text: `Bạn có chắc muốn xoá hoá đơn #${idToDelete}? Dữ liệu sẽ được hoàn nguyên như trước khi xuất hoá đơn.`,
      showCancelButton: true,
      confirmButtonText: 'Xoá',
      cancelButtonText: 'Huỷ'
    });
    if (!confirm.isConfirmed) return;

    this.guestInvoiceService.deleteInvoice(idToDelete).subscribe({
      next: async () => {
        await Swal.fire({ icon: 'success', title: 'Đã xoá', text: 'Hoá đơn đã được xoá.' });
        // Refresh invoice list + related UI
        const resCode = this.selectedReservation?.resCode;
        if (resCode) {
          this.loadInvoicesByNumber(resCode);
          this.loadPaymentDetailByResId(resCode);
          this.processDataGridSource();
        }
        // Clear selection
        this.selectedInvoiceRowKeys = [];
        this.selectedInvoiceNumber = null;
      },
      error: async (err: any) => {
        console.error('Xoá hoá đơn lỗi:', err);
        await Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Không xoá được hoá đơn. Vui lòng thử lại.' });
      }
    });
  }

  private resolveSelectedInvoiceId(): number | null {
    // Ưu tiên key được chọn trên grid (keyExpr = soHoaDon)
    const key = (this.selectedInvoiceRowKeys && this.selectedInvoiceRowKeys[0]) || this.selectedInvoiceNumber;
    if (!key) return null;
    const row = (this.invoiceListByNumber || []).find((r: any) => r.soHoaDon === key || r.id === key);
    return row?.id || null;
  }

  calculateRemain = (rowData: any) => {
    return (
      (rowData.amount || 0) - (rowData.discount || 0) - (rowData.paid || 0)
    );
  };

  calculateBalance = (rowData: any) => {
    return (
      (rowData.amount || 0) - (rowData.discount || 0) - (rowData.paid || 0)
    );
  };
  getCurrencyCodeById(id: number | undefined): string {
    return this.dataCurrency.find((c) => c.id === id)?.code || '';
  }
  get totalAmount(): number {
    return this.dataGridSource.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
  }
  get totalDiscount(): number {
    return this.dataGridSource.reduce(
      (sum, item) => sum + (item.discount || 0),
      0
    );
  }
  get TotalPaid(): number {
    return this.dataGridSource.reduce((sum, item) => sum + (item.paid || 0), 0);
  }
  get TotalBalance(): number {
    return this.dataGridSource.reduce((sum, item) => sum + (item.paid || 0), 0);
  }
  get TotalDeposit(): number {
    return this.dataDeposit.reduce((sum, item) => sum + (item.amount || 0), 0);
  }
  get totalBalance(): number {
    return this.dataGridSource
      .filter((item) => this.selectedRowKeys.includes(item.id)) // chỉ tính các dòng đang tick
      .reduce((sum, item) => {
        const balance =
          (item.amount || 0) - (item.discount || 0) - (item.paid || 0);
        return sum + balance;
      }, 0);
  }

  // Gọi khi mở popup thanh toán mở rộng
  openPaymentExtension() {
    this.lastPaymentRowsSelection = [...this.selectedRowKeys];
    this.isPaymentExtensionVisible = false;
    setTimeout(() => (this.isPaymentExtensionVisible = true), 0);
  }

  // Kiểm tra khi ấn Đồng ý trong popup thanh toán mở rộng
  async onSaveClick() {
    // Nếu selectedRowKeys khác với lần mở popup gần nhất và popup đang đóng
    if (
      !this.isPaymentExtensionVisible &&
      this.lastPaymentRowsSelection.length > 0 &&
      (this.selectedRowKeys.length !== this.lastPaymentRowsSelection.length ||
        this.selectedRowKeys.some(
          (id) => !this.lastPaymentRowsSelection.includes(id)
        ))
    ) {
      const result = await Swal.fire({
        icon: 'question',
        title: 'Danh sách dòng thanh toán đã thay đổi!',
        text: 'Bạn vừa tick thêm hoặc bỏ tick dòng thanh toán sau khi thiết lập thanh toán mở rộng. Bạn có muốn tự động thêm khoản thanh toán cho dòng mới với hình thức tiền mặt không?',
        showCancelButton: true,
        confirmButtonText: 'Đồng ý',
        cancelButtonText: 'Huỷ',
      });
      if (result.isConfirmed) {
        // Tìm các dòng mới được tick thêm
        const newIds = this.selectedRowKeys.filter(
          (id) => !this.lastPaymentRowsSelection.includes(id)
        );
        const newRows = this.dataGridSource.filter((item) =>
          newIds.includes(item.id)
        );
        for (const item of newRows) {
          // Thêm vào paymentRows 1 dòng với số tiền còn lại, hình thức tiền mặt
          this.paymentRows.push({
            date: new Date().toISOString(),
            amountUsd: 0,
            amountVnd: item.balance || 0,
            method: 'Tiền mặt',
            cardType: '',
            cardNumber: '',
            invoiceNumber: '',
            expireDate: '',
            note: '',
            companyId: item.companyId,
            creditCardId: null,
            cvv: '',
            exchangeRate: this.getUsdToVndRate() || 1,
            guestId: item.guestId,
            paymentId:
              this.dataPayment.find((p) =>
                p.name?.toLowerCase().includes('tiền mặt')
              )?.id || null,
            paymentNo: 0,
            resId: item.resCode,
            timePayment: new Date().getTime(),
          });
        }
        // Cập nhật lại lastPaymentRowsSelection để không lặp lại cảnh báo
        this.lastPaymentRowsSelection = [...this.selectedRowKeys];
        this.onConfirmPayment(true);
      } else {
        return;
      }
      this.onConfirmPayment(true);
    }
  }
  // Hàm xử lý nút Đồng ý, phân biệt 2 trường hợp
  onAgreeClick() {
    if (!this.isPaymentExtensionVisible) {
      this.onConfirmPayment(true);
    } else {
      this.onSaveClick();
    }
  }
  async onConfirmPayment(result: boolean) {
    this.confirmPaymentVisible = false;
    if (result) {
      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận thanh toán',
        text: 'Bạn có chắc chắn muốn lưu thanh toán không?',
        showCancelButton: true,
        confirmButtonText: 'Đồng ý',
        cancelButtonText: 'Huỷ',
      });
      if (confirm.isConfirmed) {
        this.doPayment();
      }
    }
  }

  doPayment() {
    const invoices: TblGuestInvoice[] = [];
    const invoiceDetails: TblGuestInvoiceDetail[] = [];
    const itemIds: number[] = [];
    const tableNames: string[] = [];

    const timePayment = new Date().getTime();
    const datePayment = new Date();

    let totalAmount = 0;

    this.dataGridSource.forEach((item) => {
      const isSelected =
        this.selectedRowKeys.includes(item.id) && item.balance > 0;
      if (!isSelected) return;

      itemIds.push(item.id);
      tableNames.push(item.sourceType);

      const detailAmount = item.amount || 0;
      totalAmount += detailAmount;

      const detail: TblGuestInvoiceDetail = {
        id: item.invoiceDetailId || 0,
        guestInvoiceId: item.guestInvoiceId || 0,
        itemId: item.id,
        amount: detailAmount,
        discount: item.discount || 0,
        itemDate: item.date ? item.date.toString() : '',
        accountForPaid: '',
        tableName: item.sourceType,
        isVat: 0,
        isService: 0,
        nights: 0,
        completed: 1,
        datePayment: datePayment,
        timePayment: timePayment,
        currencyId: 2,
        refNumber: '',
        debtDate: item.date,
        debtTime: 0,
        packageId: item.packageId || null,
        discountPercent: 0,
        selected: true,
      };

      invoiceDetails.push(detail);
    });

    // ✅ Chỉ tạo 1 invoice duy nhất nếu có dòng được chọn
    if (totalAmount === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Không có dữ liệu',
        text: 'Chưa chọn dòng nào để thanh toán hoặc các dòng đều có số dư bằng 0.',
      });
      return;
    }
    const invoiceDiscount = this.dataGridSource
      .filter(
        (item) => this.selectedRowKeys.includes(item.id) && item.balance > 0 // chỉ lấy dòng tick thủ công, loại bỏ auto-tick (balance = 0)
      )
      .reduce((sum, item) => sum + (item.discount || 0), 0);
    // Số tiền lưu vào amount là giá trị "Còn lại" trên UI (đã trừ tiền đặt trước được tick)
    const invoiceAmount = this.totalBalance - this.selectedDepositAmountManual;
    const invoice: TblGuestInvoice = {
      id: 0,
      invoiceNumber: '',
      guestResId: this.selectedReservation?.resCode || 0,
      datePayment: datePayment,
      timePayment: timePayment,
      amount: invoiceAmount,
      discount: invoiceDiscount,
      bankFee: 0,
      vat: 0,
      service: 0,
      currencyId: 2,
      groupResId: 0,
      staffId: 1,
      note: '',
      tableName: '',
      invoiceType: this.selectedInvoiceType,
      customerName: '',
      companyName: '',
      address: '',
      taxNo: '',
      completed: 1,
      invoiceStatus: 1,
      debtDate: new Date(),
      debtTime: 0,
      companyId: 1,
      isUsd: 0,
      roomCodeList: '',
      rateExchange: 1,
      confirmNum: '',
      selected: true,
    };

    invoices.push(invoice);

    // ✅ Payment detail
    let paymentDetails: TblPaymentDetail[] = [];
    if (!this.isPaymentExtensionVisible || !this.paymentRows.length) {
      // Nếu không phải thanh toán mở rộng, luôn tạo 1 payment detail cho invoice
      paymentDetails = [
        {
          amount: invoiceAmount,
          cardNumber: this.paymentForm.get('cardNumber')?.value || '',
          cashierId: 1,
          companyId: this.paymentForm.get('companyId')?.value || null,
          creditCardId: this.paymentForm.get('creditCardId')?.value || null,
          currencyId: this.paymentForm.get('currencyId')?.value || 1,
          cvv: this.paymentForm.get('cvv')?.value || '',
          datePayment: datePayment,
          exchangeRate: this.paymentForm.get('exchangeRate')?.value || 1,
          expireDate: this.paymentForm.get('expireDate')?.value || null,
          guestId: this.paymentForm.get('guestId')?.value || null,
          id: 0,
          invoiceId: 0,
          invoiceType: this.selectedInvoiceType,
          note: this.paymentForm.get('note')?.value || '',
          outlet: '',
          paymentId: this.paymentForm.get('paymentId')?.value || null,
          paymentNo: 0,
          resId: this.selectedReservation?.resCode || 0,
          timePayment: timePayment,
        },
      ];
    } else {
      paymentDetails = this.paymentRows.map((row) => ({
        amount: row.amountUsd > 0 ? row.amountUsd : row.amountVnd,
        cardNumber: row.cardNumber,
        cashierId: 1,
        companyId: row.companyId,
        creditCardId: row.creditCardId,
        currencyId: row.amountUsd > 0 ? 2 : 1,
        cvv: row.cvv,
        datePayment: row.date,
        exchangeRate: row.amountUsd > 0 ? row.exchangeRate : 1,
        expireDate: row.expireDate,
        guestId: row.guestId,
        id: 0,
        invoiceId: 0,
        invoiceType: this.selectedInvoiceType,
        note: row.note,
        outlet: '',
        paymentId: row.paymentId,
        paymentNo: 0,
        resId: this.selectedReservation?.resCode || 0,
        timePayment:
          typeof row.timePayment === 'number'
            ? row.timePayment
            : row.timePayment
              ? new Date(row.timePayment).getTime()
              : new Date().getTime(),
      }));
    }

    const requestData = {
      guestInvoiceRequest: invoice,
      guestInvoiceDetailRequest: invoiceDetails,
      paymentDetailRequest: paymentDetails,
    };

    this.guestInvoiceService.saveMultipleInvoices(requestData).subscribe({
      next: (saveResult: any) => {
        console.log('Lưu thành công');

        // Cập nhật lại danh sách hóa đơn mới nhất trước khi update deposit
        if (this.selectedReservation?.resCode) {
          this.loadInvoicesByNumber(this.selectedReservation.resCode);
        }

        this.guestInvoiceService
          .indByItemIdsAndTableNames(itemIds, tableNames)
          .subscribe((details) => {
            this.dataGridSource.forEach((item) => {
              const found = details.find(
                (d) => d.itemId === item.id && d.tableName === item.sourceType
              );
              if (found) {
                item.invoiceDetailId = found.id;
                item.guestInvoiceId = found.guestInvoiceId;
                item.completed = found.completed;
                if (item.completed) {
                  item.paid = item.amount;
                  item.balance = 0;
                } else {
                  item.balance = this.calculateBalance(item);
                }
              }
            });
          });

        // Đợi loadInvoicesByNumber xong rồi mới update deposit link
        setTimeout(() => {
          let invoiceIdToLink = 0;
          if (this.invoiceListByNumber && this.invoiceListByNumber.length > 0) {
            invoiceIdToLink = Math.max(
              ...this.invoiceListByNumber.map((inv) => inv.id)
            );
          } else if (saveResult && saveResult.id) {
            invoiceIdToLink = saveResult.id;
          }
          if (
            invoiceIdToLink &&
            this.selectedDepositRowKeys &&
            this.selectedDepositRowKeys.length > 0
          ) {
            const depositIds = this.selectedDepositRowKeys.map((row: any) =>
              typeof row === 'object' ? row.id : row
            );
            this.guestInvoiceService
              .updateDepositLinkvoiceId(depositIds, invoiceIdToLink)
              .subscribe({
                next: () => {
                  console.log(
                    'Đã cập nhật linkvoiceid cho deposit:',
                    depositIds,
                    invoiceIdToLink
                  );
                },
                error: (err) => {
                  console.error('Lỗi khi cập nhật linkvoiceid:', err);
                },
              });
          }
        }, 500); // Đợi 0.5s để loadInvoicesByNumber kịp cập nhật

        Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: 'Đã lưu thanh toán thành công!',
        }).then(() => {
          this.guestInvoiceService.getMaxInvoice().subscribe(
            (max: string) => {
              const maxNumber = Number(max) || 0;
              this.invoiceNumber = String(maxNumber + 1).padStart(6, '0');
            },
            (err) => {
              console.error('Lỗi khi lấy max invoice:', err);
              this.invoiceNumber = '000001';
            }
          );
        });
      },
      error: (err) => {
        console.error('Lỗi khi lưu:', err);
        Swal.fire({
          icon: 'error',
          title: 'Thất bại',
          text: 'Có lỗi xảy ra khi lưu thanh toán!',
        });
      },
    });
  }

  // Hàm hiển thị giá trị đối trừ cho cột Đối trừ
  depositContraValue = (row: any) => {
    return row.linkInvoiceId ? row.amount : 0;
  };

  // Hàm cellPrepared để disable checkbox chọn dòng đã đối trừ
  onDepositCellPrepared = (e: any) => {
    if (e.rowType === 'data' && e.data.linkInvoiceId != null) {
      // Áp dụng cho từng cell trong row
      e.cellElement.style.backgroundColor = '#ffffff'; // nền trắng
      e.cellElement.style.color = 'red'; // chữ đỏ
    }
  };

  onContextMenuPreparing(e: any) {
    if (e.row && e.row.rowType === 'data') {
      const isRackRate = e.row.data.sourceType === 'TblRackRate';
      const isPackage = e.row.data.sourceType === 'TblGuestPackage';

      e.items = [
        {
          text: 'Sửa đặt phòng',
          onItemClick: () => this.viewDetails(e.row.data),
          disabled: !isRackRate,
        },
        {
          text: 'Sửa đặt phòng khách đoàn',
          onItemClick: () => this.editRow(e.row.data),
          disabled: true,
        },
        {
          text: 'Sửa giá phòng',
          onItemClick: () => this.deleteRow(e.row.data),
          disabled: !isRackRate,
        },
        {
          text: 'Sửa giá phòng khách đoàn',
          onItemClick: () => this.openGroupChangeRoomPrice(),
          disabled: !(isRackRate && this.isGroupMode),
        },
        {
          text: 'Thêm dịch vụ',
          onItemClick: () => this.addService(e.row.data),
          disabled: !(isRackRate || isPackage),
        },
        {
          text: 'Sửa dịch vụ',
          onItemClick: () => this.editService(e.row.data),
          disabled: !isPackage,
        },
        {
          text: 'Xoá dịch vụ',
          onItemClick: () => this.deleteRow(e.row.data),
          disabled: !isPackage,
        },
        {
          text: 'Chuyển thanh toán',
          onItemClick: () => this.deleteRow(e.row.data),
          disabled: true,
        },
      ];
    }
  }

  openGroupChangeRoomPrice(): void {
    if (!this.isGroupMode || !this.groupResId) return;
    const currencyId = this.selectedReservation?.currencyId || null;
    const currencyCode = currencyId ? this.getCurrencyCodeById(currencyId) : '';
    const groupName =
      (this.groupData &&
        (this.groupData.groupName || this.groupData?.group?.groupName)) ||
      (this.groupsInfo &&
        (this.groupsInfo.groupName || this.groupsInfo?.group?.groupName)) ||
      '';

    this.roomPriceData = {
      resCode: this.groupResId,
      groupName: groupName,
      arrivalDate: this.selectedReservation?.arrivalDate || null,
      departureDate: this.selectedReservation?.departureDate || null,
      nights: this.selectedReservation?.nights || 0,
      currency: currencyCode,
      currencyId: currencyId,
      rooms: [],
    };
    this.isOpenChangePrice = true;
  }

  addService(rowData: any) {
    // Mở popup thêm mới dịch vụ, truyền thông tin phòng, ngày, v.v. nếu cần
    this.selectedPackageData = {
      guestPackageId: null, // null để phân biệt là thêm mới
      // Có thể truyền thêm thông tin phòng, ngày, v.v. nếu cần
      roomNo: this.selectedReservation?.roomNo,
      resCode: this.selectedReservation?.resCode,
      arrivalDate: this.selectedReservation?.arrivalDate,
      departureDate: this.selectedReservation?.departureDate,
    };
    this.isServicePopupVisible = true;
  }

  viewDetails(rowData: any) {
    if (rowData.sourceType === 'TblRackRate') {
      // Lấy tất cả dòng rackrate và chuyển đổi trường ngày nếu cần
      const allRackRates = this.dataGridSource
        .filter((item) => item.sourceType === 'TblRackRate')
        .map((item) => ({
          ...item,
          nightDate: item.date
            ? typeof item.date === 'string'
              ? item.date
              : this.formatDateToSlash(new Date(item.date))
            : '',
          nightRate: item.amount || 0,
          paid:
            item.paid && item.paid > 0
              ? item.paid + item.discount || 0
              : item.paid || 0,
        }));

      this.rackRateDialogData = {
        rackRateData: allRackRates,
        arrivalDate: this.selectedReservation.arrivalDate,
        departureDate: this.selectedReservation.departureDate,
        roomId: this.selectedReservation.roomNo,
        currencyId: this.selectedReservation.currencyId,
        cost: rowData.amount,
        code: this.selectedReservation.resCode,
        customerName: this.selectedReservation.guestFirstName,
        adults: this.selectedReservation.noAdults,
        children: this.selectedReservation.noChildren,
        rateTypeId: this.selectedReservation.rateTypeId,
      };
      this.isRackRatePopupVisible = true;
    } else if (rowData.sourceType === 'TblGuestPackage') {
      this.selectedPackageData = {
        guestPackageId: rowData.id,
      };
      this.isServicePopupVisible = true;
    }
  }

  editService(rowData: any) {
    if (rowData.sourceType === 'TblGuestPackage') {
      this.selectedPackageData = {
        guestPackageId: rowData.id,
      };
      this.isServicePopupVisible = true;
    }
  }
  onDepositSelectionChanged(event: any) {
    // Luôn giữ các dòng đã đối trừ (linkInvoiceId != null) được chọn
    const alwaysSelectedIds = this.dataDeposit
      .filter((row) => row.linkInvoiceId != null)
      .map((row) => row.id);

    // Gộp lại các id được chọn mới + id phải giữ
    this.selectedDepositRowKeys = Array.from(
      new Set([...(event.selectedRowKeys || []), ...alwaysSelectedIds])
    );

    // Tính lại tổng tiền đặt cọc đã chọn
    if (this.selectedDepositRowKeys.length > 0) {
      // Chỉ tính các dòng deposit được tick thủ công (không phải auto-tick đỏ)
      this.selectedDepositAmount = this.dataDeposit
        .filter(
          (row) =>
            this.selectedDepositRowKeys.includes(row.id) && row.balance > 0
        )
        .reduce((sum: number, row: any) => sum + (row.amount || 0), 0);
    } else {
      this.selectedDepositAmount = 0;
    }
    // Debug: log các giá trị khi tick đặt cọc
    console.log('selectedDepositRowKeys:', this.selectedDepositRowKeys);
    console.log('dataDeposit:', this.dataDeposit);
    console.log(
      'selectedDepositAmountManual:',
      this.selectedDepositAmountManual
    );
  }

  // Hàm chuyển đổi ngày về dd/MM/yyyy
  formatDateToSlash(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  editRow(rowData: any) {
    console.log('Chỉnh sửa:', rowData);
  }

  deleteRow(rowData: any) {
    console.log('Xóa:', rowData);
  }
  print() {
    if (!this.selectedReservation?.resCode) return;
    const resCode = this.selectedReservation.resCode;
    const encoded = btoa(String(resCode));
    const roomGrouped = this.isRoomChargeGrouped ? '1' : '0';
    const multiCurrency = this.isMultiCurrencyChecked ? '1' : '0';
    const viewMode = 'all';
    this.isPrintOptionsVisible = false;
    this.router.navigate(['/dashboard/account-payment/print', encoded], {
      queryParams: { roomGrouped, multiCurrency, viewMode },
    });
  }

  // Print preview helpers
  zoomIn() {
    this.previewFitMode = 'none';
    this.previewZoom = Math.min(this.previewZoom + 0.1, 3);
    this.persistViewerState();
  }

  zoomOut() {
    this.previewFitMode = 'none';
    this.previewZoom = Math.max(this.previewZoom - 0.1, 0.3);
    this.persistViewerState();
  }

  resetZoom() {
    this.previewFitMode = 'none';
    this.previewZoom = 1;
    this.persistViewerState();
  }

  doNativePrint() {
    // Print all pages regardless of preview mode
    this.isPrintingMode = true;
    setTimeout(() => {
      window.print();
      this.isPrintingMode = false;
    });
  }

  closePrintPreview() {
    this.persistViewerState();
    this.showInvoice = false;
  }
  // Pagination controls
  onPagesComputed(count: number) {
    this.totalPages = Math.max(1, count || 1);
    this.currentPageIndex = Math.min(
      this.currentPageIndex,
      this.totalPages - 1
    );
  }
  firstPage() {
    if (this.totalPages > 0) this.currentPageIndex = 0;
  }
  prevPage() {
    if (this.currentPageIndex > 0) this.currentPageIndex--;
  }
  nextPage() {
    if (this.currentPageIndex < this.totalPages - 1) this.currentPageIndex++;
  }
  lastPage() {
    if (this.totalPages > 0) this.currentPageIndex = this.totalPages - 1;
  }
  onGotoPage(val: any) {
    const n = Number(val) || 1;
    this.currentPageIndex = Math.min(Math.max(0, n - 1), this.totalPages - 1);
  }
  // Zoom helpers
  setZoomPercent(val: any) {
    const n = Number(val) || 100;
    this.previewFitMode = 'none';
    this.previewZoom = Math.max(0.3, Math.min(3, n / 100));
    this.persistViewerState();
  }
  fitWidth() {
    // Compute fit-to-width based on container width and page width (210mm)
    const canvas = document.querySelector('.canvas') as HTMLElement | null;
    if (!canvas) return;
    const available = canvas.clientWidth - 32; // minus padding
    const pagePx = 794; // approx width of 210mm at 96dpi
    this.previewFitMode = 'width';
    this.previewZoom = Math.max(0.3, Math.min(3, available / pagePx));
    this.persistViewerState();
  }
  fitPage() {
    // Fit page to height
    const canvas = document.querySelector('.canvas') as HTMLElement | null;
    if (!canvas) return;
    const available = canvas.clientHeight - 32; // minus padding
    const pagePxH = 1123; // approx height of 297mm at 96dpi
    this.previewFitMode = 'page';
    this.previewZoom = Math.max(0.3, Math.min(3, available / pagePxH));
    this.persistViewerState();
  }
  // Persist/restore viewer state for a consistent experience
  persistViewerState() {
    try {
      const state = {
        zoom: this.previewZoom,
        viewMode: this._previewViewMode,
        fitMode: this.previewFitMode,
      };
      sessionStorage.setItem(
        'accountPayment.printViewer',
        JSON.stringify(state)
      );
    } catch { }
  }
  restoreViewerState() {
    try {
      const raw = sessionStorage.getItem('accountPayment.printViewer');
      if (!raw) return;
      const st = JSON.parse(raw);
      if (typeof st.zoom === 'number')
        this.previewZoom = Math.max(0.3, Math.min(3, st.zoom));
      if (st.viewMode === 'single' || st.viewMode === 'all')
        this._previewViewMode = st.viewMode;
      if (
        st.fitMode === 'none' ||
        st.fitMode === 'width' ||
        st.fitMode === 'page'
      )
        this.previewFitMode = st.fitMode;
    } catch { }
  }

  // Getter/setter to allow templates to bind and we persist automatically
  get previewViewMode(): 'single' | 'all' {
    return this._previewViewMode;
  }
  set previewViewMode(v: 'single' | 'all') {
    this._previewViewMode = v;
    this.persistViewerState();
  }
  groupRoomCharge() {
    if (!this.isRoomChargeGrouped) {
      const isRoomCharge = (item: any) =>
        item.service && item.service.toLowerCase().includes('room charge');
      const roomRows = this.dataGridSource.filter(isRoomCharge);
      if (roomRows.length < 2) return;

      // Lưu lại bản gốc để có thể tách ra
      this.originalRoomChargeRows = [...roomRows];

      // Gom theo phòng: ưu tiên dùng field roomNo; fallback parse từ service "<room>: Tiền phòng..."
      const getRoomKey = (row: any) =>
        row.roomNo ||
        (typeof row.service === 'string'
          ? (row.service.split(':')[0] || '---').trim()
          : '---');
      const groups: Record<string, any[]> = {};
      for (const r of roomRows) {
        const key = getRoomKey(r);
        if (!groups[key]) groups[key] = [];
        groups[key].push(r);
      }

      // Tạo 1 dòng gộp cho mỗi phòng
      const groupedRows: any[] = [];
      Object.entries(groups).forEach(([roomKey, rows]) => {
        const totalAmount = rows.reduce((sum, rr) => sum + (rr.amount || 0), 0);
        const totalPaid = rows.reduce((sum, rr) => sum + (rr.paid || 0), 0);
        const totalDiscount = rows.reduce(
          (sum, rr) => sum + (rr.discount || 0),
          0
        );
        const totalBalance = rows.reduce(
          (sum, rr) => sum + (rr.balance || 0),
          0
        );
        const totalNights = rows.length;

        // Xác định khoảng ngày
        const dates = rows.map((r) => {
          if (typeof r.date === 'string' && r.date.includes('/')) {
            const [day, month, year] = r.date.split('/');
            return new Date(+year, +month - 1, +day);
          }
          return r.date ? new Date(r.date) : new Date();
        });
        dates.sort((a, b) => a.getTime() - b.getTime());
        const minDate = dates[0];
        const maxDate = dates[dates.length - 1];
        const dateValue = maxDate ? maxDate.getTime() : null;
        const dateRange =
          minDate && maxDate && minDate.getTime() !== maxDate.getTime()
            ? `${minDate.toLocaleDateString(
              'vi-VN'
            )} - ${maxDate.toLocaleDateString('vi-VN')}`
            : maxDate
              ? maxDate.toLocaleDateString('vi-VN')
              : '';

        const base = rows[0];
        groupedRows.push({
          ...base,
          // Hiển thị "từ ngày - đến ngày" ngay trong cột Ngày
          date: dateRange,
          dateRange,
          service: `${roomKey}: Tiền phòng / Room charge`,
          amount: totalAmount,
          paid: totalPaid,
          discount: totalDiscount,
          balance: totalBalance,
          nights: totalNights,
        });
      });

      // Thay thế toàn bộ dòng tiền phòng bằng các dòng đã gộp theo phòng
      this.dataGridSource = [
        ...this.dataGridSource.filter((item) => !isRoomCharge(item)),
        ...groupedRows,
      ];
      this.isRoomChargeGrouped = true;
    } else {
      // Lấy lại các id của các dòng tiền phòng gốc
      const roomChargeIds = this.originalRoomChargeRows.map((item) => item.id);
      this.dataGridSource = [
        ...this.dataGridSource.filter(
          (item) =>
            !(
              item.service && item.service.toLowerCase().includes('room charge')
            )
        ),
        ...this.originalRoomChargeRows,
      ];
      // Tick lại các dòng tiền phòng gốc
      this.selectedRowKeys = Array.from(
        new Set([
          ...this.selectedRowKeys.filter((id) => !roomChargeIds.includes(id)),
          ...roomChargeIds,
        ])
      );
      this.isRoomChargeGrouped = false;
    }
  }
  exportExcel(): void {
    this.showInvoice = true;
    const info = this.invoicePayment;
    const items: any[] = this.invoiceData?.items || this.dataGridSource;
    const deposit = this.invoiceDeposit?.totalDeposit || 0;
    const totalAmount = items.reduce((sum, i) => sum + (i.amount || 0), 0);
    const totalDiscount = items.reduce((sum, i) => sum + (i.discount || 0), 0);
    const totalAfterDiscount = items.reduce(
      (sum, i) => sum + ((i.amount || 0) - (i.discount || 0)),
      0
    );
    const totalPaid = items.reduce((sum, i) => sum + (i.paid || 0), 0);
    const totalBalance = items.reduce((sum, i) => sum + (i.balance || 0), 0);

    const wsData: any[][] = [
      ['ORA HOTEL'],
      [
        'Add: Số 5-22-23 - khu đô thị mới Văn Phú - phường Phú La, Hà Nội, Việt Nam',
      ],
      ['Tel: +84 936 286 686 Fax:'],
      ['Email: ______ Website: ______'],
      [],
      ['HÓA ĐƠN THANH TOÁN'],
      ['CHECK OUT BILL'],
      [],
      [
        'Tên (Name):',
        info?.guestFirstName || '',
        '',
        'Rsv Code:',
        info?.resCode || '',
      ],
      [
        'Công ty (Company):',
        info?.company || '',
        '',
        'Ngày đến (Arrival):',
        info?.arrivalDate
          ? new Date(info.arrivalDate).toLocaleDateString('vi-VN')
          : '',
      ],
      [
        'Địa chỉ (Address):',
        info?.address || '',
        '',
        'Ngày đi (Departure):',
        info?.departureDate
          ? new Date(info.departureDate).toLocaleDateString('vi-VN')
          : '',
      ],
      [
        'Số phòng (Room No):',
        info?.roomNo || '',
        '',
        'Số khách (No. of pax):',
        info?.NoGuest || '',
      ],
      [
        'Thu ngân (Cashier):',
        '',
        '',
        'Phương thức thanh toán:',
        info?.paymentMethod || '',
      ],
      [],
      // Tiêu đề bảng
      [
        'STT',
        'Ngày',
        'Số',
        'Chi tiết',
        'Số tiền',
        'Giảm giá',
        'Sau giảm giá',
        'Phí dịch vụ',
        'Thuế VAT',
        'Thanh toán',
        'Còn lại',
      ],
    ];

    // Thêm dữ liệu từng dòng
    items.forEach((item: any, idx: number) => {
      wsData.push([
        idx + 1,
        item.date
          ? typeof item.date === 'string'
            ? item.date
            : new Date(item.date).toLocaleDateString('vi-VN')
          : '',
        item.refNo || '',
        item.service || '',
        item.amount || '',
        item.discount || '',
        (item.amount || 0) - (item.discount || 0),
        item.serviceCharge || '', // nếu có
        item.vat || '', // nếu có
        item.paid || '',
        item.balance || '',
      ]);
    });

    // Dòng tổng kết
    wsData.push([
      '',
      '',
      '',
      'Cộng tiền vnd (Balance due in vnd)',
      totalAmount,
      totalDiscount,
      totalAfterDiscount,
      '',
      '',
      totalPaid,
      totalBalance,
    ]);
    wsData.push([
      '',
      '',
      '',
      'Đặt cọc vnd (Deposit in vnd)',
      '',
      '',
      '',
      '',
      '',
      deposit,
      '',
    ]);
    wsData.push([
      '',
      '',
      '',
      'Tổng tiền vnd (Balance due in vnd)',
      '',
      '',
      '',
      '',
      '',
      '',
      totalBalance,
    ]);
    wsData.push([]);
    wsData.push([
      'Số tiền bằng chữ (In words):',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'Hai trăm năm mươi nghìn đồng chẵn',
    ]);
    wsData.push([]);
    wsData.push([
      'Khách hàng (Customer)',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'Thu ngân (Cashier)',
    ]);

    // Xuất file
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Invoice');
    XLSX.writeFile(wb, 'invoice.xlsx');
    this.showInvoice = false;
  }
  exportPDF() {
    this.showInvoice = true;
    setTimeout(() => {
      const printSection = document.getElementById('print-section');
      if (!printSection) return;

      html2canvas(printSection).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('invoice.pdf');
        this.showInvoice = false;
      });
    }, 300);
  }
  // removed preview export helpers
  goToDashboard() {
    // Điều hướng về trang trước đó nếu có, mặc định về homepage
    if (this.previousPage === 'cashier') {
      this.router.navigate(['/dashboard/cashier-management']);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }
  get selectedDepositAmountManual(): number {
    // Nếu chưa tick đặt cọc nào thì trả về 0
    if (
      !this.selectedDepositRowKeys ||
      this.selectedDepositRowKeys.length === 0
    )
      return 0;
    // Chỉ tính các deposit đang được tick và chưa đối trừ (linkInvoiceId == null)
    return this.dataDeposit
      .filter(
        (row) =>
          this.selectedDepositRowKeys.includes(row.id) &&
          row.linkInvoiceId == null
      )
      .reduce((sum: number, row: any) => sum + (row.amount || 0), 0);
  }

  get paymentAmount(): number {
    // Còn lại - Tiền đặt trước (chỉ tính các khoản đặt cọc user tick thủ công)
    return (this.totalBalance ?? 0) - (this.selectedDepositAmountManual ?? 0);
  }

  groupRoomChargesForPrint() {
    if (!this.invoiceData?.items) return [];
    const groups: { [key: string]: any } = {};
    for (const item of this.invoiceData.items) {
      if (item.service && item.service.toLowerCase().includes('room charge')) {
        const type = item.roomType || 'Room charge';
        if (!groups[type]) {
          groups[type] = {
            roomType: type,
            date: item.date,
            refNo: item.refNo || '',
            service: item.service,
            nights: 0,
            nightRate: this.selectedReservation?.nightRate || 0,
            amount: 0,
            paid: 0,
            balance: 0,
          };
        }
        groups[type].nights += 1; // Mỗi dòng là 1 đêm
        groups[type].amount += item.amount || 0;
        groups[type].paid += item.paid || 0;
        groups[type].balance += item.balance || 0;
      }
    }
    return Object.values(groups);
  }

  onGroupRoomChargeCheckboxChanged(checked: boolean) {
    this.isRoomChargeGrouped = checked;
    if (checked) {
      this.invoiceDataGrouped = {
        ...this.invoiceData,
        items: this.groupRoomChargesForPrint(),
      };
      console.log('Dữ liệu in gộp loại tiền phòng:', this.invoiceDataGrouped);
    }
  }

  onPaymentRowsChange(rows: any[]) {
    this.paymentRows = rows;
  }

  onExit() {
    this.routerService.back();
  }
}
