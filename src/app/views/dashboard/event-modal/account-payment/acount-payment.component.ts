// ...imports...
import { Component, Input, OnInit, OnDestroy, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { GroupInvoiceService } from 'src/app/_services/groupinvoice.service';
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
export class AccountPaymentComponent implements OnInit, OnDestroy {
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
  reservationId: number | null = null;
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
  dataPayment: { id: number | undefined; name: string | undefined; code?: string }[] = [];
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataCompanies: { id: number | undefined; name: string | undefined }[] = [];
  selectedPaymentType: number | null = null;
  selectedCreditCard: boolean = false;
  private cashPaymentId: number | null = null;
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
    if (this.isGroupMode && this.groupId) {
      this.loadGroupAccountPayment(this.groupId);
    } else if (this.selectedReservation?.id ?? this.reservationId) {
      this.processDataGridSource();
    }
  };

  // ==== Group payment context fields ==== 
  isGroupMode: boolean = false; // đang ở chế độ thanh toán đoàn
  // Đổi về tên chuẩn groupId (trước dùng sai groupResId). Giữ getter/setter legacy cho tương thích.
  groupId: number | null = null; // group id chuẩn
  get groupResId(): number | null { return this.groupId; }
  set groupResId(v: number | null) { this.groupId = v; }
  groupData: any = null; // thông tin groupData
  groupsInfo: any = null; // thông tin groupsInfo
  groupAccountPaymentRaw: any = null; // dữ liệu thô API group-account-payment
  groupAccountPaymentArray: any[] = []; // mảng đã chuẩn hoá để build grid

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private reservationService: ReservationsService,
    private packageService: PackagesService,
    private guestInvoiceService: GuestInvoiceService,
    private groupInvoiceService: GroupInvoiceService,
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
        this.groupId;
      return groupCode ?? this.selectedReservation?.id ?? this.selectedReservation?.resCode ?? '';
    }
    return this.selectedReservation?.id ?? this.selectedReservation?.resCode ?? '';
  }
  ngOnInit(): void {
    this.initGroupContext();
    if (this.isGroupMode && this.groupId) {
      this.loadGroupAccountPayment(this.groupId);
    }
    // Log kiểm tra tên và địa chỉ khách hàng
    console.log('Tên khách hàng:', this.selectedReservation?.guestFirstName);
    console.log('Địa chỉ khách hàng:', this.selectedReservation?.address);
    const his = sessionStorage.getItem('his');
    this.previousPage = his;
    this.currentDate = new Date();
    this.currentTime = this.getCurrentTime();
    const invoiceApi = this.isGroupMode ? this.groupInvoiceService : this.guestInvoiceService;
    invoiceApi.getMaxInvoice().subscribe(
      (max: string) => {
        const maxNumber = Number(max) || 0;
        this.invoiceNumber = String(maxNumber + 1).padStart(6, '0');
      },
      (err) => {
        console.error('Lỗi khi lấy max invoice:', err);
        this.invoiceNumber = '000001';
      }
    );

    // Lấy reservationId từ route param (giải mã Base64)
    this.route.paramMap.subscribe((params) => {
      const reservationIdParam = params.get('guestResId');
      if (reservationIdParam) {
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
        // ✅ Giữ chế độ group nếu đã có context lưu trong sessionStorage
        const persistentGroupCtx = !!sessionStorage.getItem('groupPaymentContext');
        if (this.isGroupMode && !wantsGroup && !persistentGroupCtx) {
          this.exitGroupMode('[ROUTE] guestResId (no group intent & no persisted context) → switch to single');
        }
        let decoded = reservationIdParam;
        try {
          decoded = atob(reservationIdParam);
        } catch (e) {
          // Nếu không phải base64 thì giữ nguyên
        }
        const reservationIdNum = Number(decoded);
        this.reservationId = !isNaN(reservationIdNum) ? reservationIdNum : null;
        this.reservationsService.getReservationById(reservationIdNum).subscribe({
          next: (reservation) => {
            console.log('API trả về reservation:', reservation);
            this.selectedReservation = reservation?.reservation;
            this.reservationId =
              (this.selectedReservation?.id != null ? Number(this.selectedReservation.id) : null) ??
              this.reservationId;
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
            if (this.reservationId) {
              this.loadInvoicesByNumber(this.reservationId);
              this.loadPaymentDetailByResId(this.reservationId);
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
    this.clearGroupPaymentContext();
    this.isGroupMode = false;
    this.groupId = null;
    // If we already have a selectedReservation (from route) then rebuild single grid
    if (this.selectedReservation?.id ?? this.reservationId) {
      this.processDataGridSource();
    }
  }

  private clearGroupPaymentContext() {
    try {
      sessionStorage.removeItem('groupPaymentContext');
      sessionStorage.removeItem('groupResId');
      sessionStorage.removeItem('groupId');
    } catch { }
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
        if (state.groupResId) this.groupId = Number(state.groupResId); // legacy state key
        if (state.groupData) this.groupData = state.groupData;
        if (state.groupsInfo) this.groupsInfo = state.groupsInfo;
      }
    }

    // 2. sessionStorage (legacy)
    if (!this.groupId) {
      const ss = sessionStorage.getItem('groupResId');
      if (ss) this.groupId = Number(ss);
    }
    // 3. sessionStorage (context object) — không dùng localStorage để tránh dính tab khác
    if (!this.groupId || !this.groupData || !this.groupsInfo) {
      try {
        const rawSS = sessionStorage.getItem('groupPaymentContext');
        if (rawSS) {
          const parsed = JSON.parse(rawSS);
          // Backward/forward compatible: allow either groupId or legacy groupResId
          const parsedGroupId =
            parsed.groupId != null
              ? parsed.groupId
              : parsed.groupResId != null
                ? parsed.groupResId
                : null;
          if (!this.groupId && parsedGroupId != null)
            this.groupId = Number(parsedGroupId);
          if (!this.groupData && parsed.groupData)
            this.groupData = parsed.groupData;
          if (!this.groupsInfo && parsed.groupsInfo)
            this.groupsInfo = parsed.groupsInfo;
        }
      } catch (e) {
      }
    }

    this.isGroupMode = !!(this.groupId && this.groupId > 0);

    // Lưu context vào sessionStorage để F5 trong cùng tab vẫn còn — không lưu localStorage
    if (this.isGroupMode) {
      try {
        // legacy single-key used elsewhere
        sessionStorage.setItem('groupResId', String(this.groupId));
        sessionStorage.setItem(
          'groupPaymentContext',
          JSON.stringify({
            groupId: this.groupId,
            groupResId: this.groupId,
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
      const canonicalGroupId = this.groupData?.groupId != null ? Number(this.groupData.groupId) : this.groupId;
      if (this.isGroupMode && canonicalGroupId) {
        // Thu thập toàn bộ resCode thuộc group để log phục vụ kiểm tra
        const resCodes = this.extractGroupResCodes();
        const confirm = await Swal.fire({
          icon: 'question',
          title: 'Xác nhận trả phòng đoàn',
          text: `Bạn có chắc muốn checkout toàn bộ group (groupId=${canonicalGroupId}) không?`,
          showCancelButton: true,
          confirmButtonText: 'Checkout đoàn',
          cancelButtonText: 'Huỷ'
        });
        if (!confirm.isConfirmed) return;

        this.checkoutService.checkoutGroup(canonicalGroupId).subscribe({
          next: async (resp: any) => {
            const msg = resp?.messageResponse || resp?.message || 'Checkout group thành công.';
            const isErrorLike = /không thể|chưa thể|fail|error|lỗi/i.test(String(msg));
            if (isErrorLike) {
              await Swal.fire({ icon: 'warning', title: 'Không thể checkout đoàn', text: msg });
              return;
            }
            await Swal.fire({ icon: 'success', title: 'Thành công', text: msg });
            this.goToDashboard();
          },
          error: async (err: any) => {
            const message = err?.error?.messageResponse || err?.error?.message || err?.message || 'Checkout group thất bại.';
            if (err?.status === 409) {
              await Swal.fire({ icon: 'warning', title: 'Không thể checkout đoàn', text: message });
            } else {
              await Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
            }
          }
        });
        return;
      }

      // Single reservation checkout
      const resId = Number(this.selectedReservation?.id || this.selectedReservation?.resCode);
      if (!resId) {
        await Swal.fire({ icon: 'info', title: 'Thiếu thông tin', text: 'Không xác định được resId để trả phòng.' });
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
          const msg = resp?.messageResponse || resp?.message || 'Checkout thành công.';
          const isErrorLike = /không thể|chưa thể|fail|error|lỗi/i.test(String(msg));
          if (isErrorLike) {
            await Swal.fire({ icon: 'warning', title: 'Không thể trả phòng', text: msg });
            return;
          }
          await Swal.fire({ icon: 'success', title: 'Thành công', text: msg });
          this.goToDashboard();
        },
        error: async (err: any) => {
          const message = err?.error?.messageResponse || err?.error?.message || err?.message || 'Checkout thất bại.';
          if (err?.status === 409) {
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

  // Helper: lấy danh sách resCode từ dữ liệu group đã load
  private extractGroupResCodes(): (number | string)[] {
    if (!this.groupAccountPaymentArray || !Array.isArray(this.groupAccountPaymentArray)) return [];
    const codes: (number | string)[] = [];
    for (const entry of this.groupAccountPaymentArray) {
      // Các khả năng khác nhau về cấu trúc
      const r = entry?.reservation || entry?.groupReservation || entry || {};
      let code: any = r?.resCode || r?.res_code || r?.code;
      // Nếu không có, thử đào sâu thêm
      if (!code && r?.reservation) code = r.reservation.resCode;
      if (!code && entry?.reservationData) code = entry.reservationData.resCode;
      if (code != null) codes.push(code);
    }
    // Loại bỏ trùng
    return [...new Set(codes)];
  }

  loadGroupAccountPayment(groupId: number): void {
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
        // Chuẩn hoá cấu trúc dữ liệu trả về thành mảng reservations
        let groupArray: any[] = [];
        if (Array.isArray(data)) {
          groupArray = data;
        } else if (Array.isArray(data?.reservations)) {
          groupArray = data.reservations;
        } else if (Array.isArray(data?.reservationList)) {
          groupArray = data.reservationList;
        } else if (Array.isArray(data?.items)) {
          groupArray = data.items;
        } else if (data && typeof data === 'object') {
          // Thử lấy values nếu object dạng { "123": {...}, "124": {...} }
          const vals = Object.values(data).filter((v: any) => typeof v === 'object');
          // Heuristic: nếu mỗi value có field rackrate hoặc packages thì coi như reservation entry
          if (vals.every((v: any) => v && (v.rackrate || v.rackRateList || v.packages || v.packageList))) {
            groupArray = vals as any[];
          }
        }
        if (!Array.isArray(groupArray) || groupArray.length === 0) {
          console.warn('[GROUP PAYMENT] Không xác định được mảng reservation từ API group-account-payment');
        }
        // Lưu mảng chuẩn hoá
        this.groupAccountPaymentArray = Array.isArray(groupArray) ? groupArray : [];
        // Fallback gán selectedReservation từ dữ liệu đoàn để tránh undefined trong template
        if (this.isGroupMode && !this.selectedReservation && this.groupAccountPaymentArray.length) {
          try {
            const first = this.groupAccountPaymentArray[0];
            const res = first?.reservation || first?.groupReservation || first || {};
            this.selectedReservation = { ...res };
            // Map thông tin guest nếu có
            const guestsArr = first?.guests || first?.linkGuests || [];
            if (Array.isArray(guestsArr) && guestsArr.length) {
              const g = guestsArr[0];
              this.selectedReservation.guestFirstName = g.firstName || g.name || '';
              this.selectedReservation.address = g.address || '';
              this.selectedReservation.gender = g.gender || '';
            }
            // Đảm bảo có roomNo nếu template cần
            if (!this.selectedReservation.roomNo) {
              this.selectedReservation.roomNo = res?.room?.roomNo || res?.roomNo || '---';
            }
            console.log('[GROUP PAYMENT] Fallback selectedReservation từ group data:', this.selectedReservation);
          } catch (e) {
            console.warn('[GROUP PAYMENT] Không thể map selectedReservation fallback:', e);
          }
        }
        // Nếu đã có packages thì build ngay, nếu chưa sẽ build khi loadPackages/currency gọi lại
        if (this.isGroupMode && this.dataPackages && this.dataPackages.length > 0 && this.groupAccountPaymentArray.length) {
          this.buildGroupDataGrid(this.groupAccountPaymentArray);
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
    // Backend group-invoice không có API getPaymentDetail theo resId; tránh gọi nhầm guest API khi đang thanh toán đoàn.
    if (this.isGroupMode) {
      this.paymentDetailList = [];
      return;
    }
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
    const invoices$ = this.isGroupMode
      ? this.groupId
        ? this.groupInvoiceService.getInvoicesByGroupResId(this.groupId)
        : null
      : this.guestInvoiceService.getInvoicesByResId(guestResId);

    if (!invoices$) {
      this.invoiceListByNumber = [];
      return;
    }

    invoices$.subscribe({
      next: (data) => {
        console.log(this.isGroupMode ? 'groupId' : 'guestResId', this.isGroupMode ? this.groupId : guestResId);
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
                  sum + (inv.amount || 0),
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
        console.error(
          this.isGroupMode
            ? 'Lỗi khi load danh sách hóa đơn theo groupResId:'
            : 'Lỗi khi load danh sách hóa đơn theo guestResId:',
          err
        );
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
        if (this.isGroupMode && this.groupAccountPaymentArray.length) {
          this.buildGroupDataGrid(this.groupAccountPaymentArray);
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
          if (this.groupAccountPaymentArray.length) {
            this.buildGroupDataGrid(this.groupAccountPaymentArray);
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
          code: source.code,
        }));
        console.log('Phương thức thanh toán:', this.dataPayment);

        // ✅ Set mặc định phương thức thanh toán có code = 'CASH'
        const cash = data.find((p) => (p.code || '').toUpperCase() === 'CASH');
        if (cash && cash.id) {
          this.cashPaymentId = Number(cash.id);

          // Khách lẻ: mở lên luôn mặc định tiền mặt (giống group)
          if (!this.isGroupMode) {
            this.applyDefaultCashPayment(true);
          }
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }

  private applyDefaultCashPayment(force: boolean = false) {
    if (this.isGroupMode) return;
    const current = this.paymentForm.get('paymentId')?.value;
    if (!force && current != null) return;

    const cashId =
      this.cashPaymentId ??
      (this.dataPayment.find((p) => (p.code || '').toUpperCase() === 'CASH')
        ?.id as number | undefined) ??
      null;

    if (cashId != null) {
      this.paymentForm.patchValue({ paymentId: Number(cashId) });
      this.selectedPaymentType = Number(cashId);
      this.selectedCreditCard = this.selectedPaymentType === 9;
    }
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
    const reservationId =
      (this.selectedReservation?.id != null
        ? Number(this.selectedReservation.id)
        : null) ?? this.reservationId;
    const roomNo = this.selectedReservation?.roomNo ?? '---';

    if (!reservationId || !this.dataPackages.length) return;

    this.reservationService.getAccountPaymentById(reservationId).subscribe(
      (data: AccountPaymentInfo) => {
        const rackrates = data.rackrate.map((r, index) => ({
          stt: index + 1,
          id: r.id,
          date: r.nightDate,
          paid: r.paid && r.paid > 0 ? r.paid - (r.discount || 0) : r.paid || 0,
          discount: r.discount,
          discountPercent: r.discountPercent,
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
          // paid hiển thị đã trừ discount nếu có
          // const paidVal =
          //   p.totalDue && p.totalDue > 0
          //     ? p.totalDue - (p.discount || 0)
          //     : p.totalDue || 0;
          return {
            stt: rackrates.length + deposits.length + index + 1,
            id: p.id,
            date: p.vDate,
            soHoaDon: '',
            paid: p.credit,
            amount: p.amount || 0,
            discount: p.discount || 0,
            currency: this.getCurrencyCodeById(p.currencyId),
            ghiChu: p.note || '',
            service: `${roomNo}: ${packageName}`,
            balance: (p.totalDue || 0) - (p.credit || 0),
            sourceType: 'TblGuestPackage',
            guestInvoiceId: null,
            discountPercent: p.discountPercent,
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

          // Sync selectedPaymentType with form value and default CASH for khách lẻ
          this.selectedPaymentType = this.paymentForm.get('paymentId')?.value;
          this.selectedCreditCard = this.selectedPaymentType === 9;
          this.applyDefaultCashPayment(false);
        }
        this.dataDeposit = deposits;
        this.dataGridSource = [...rackrates, ...packages];
        this.originalDataGridSource = [...this.dataGridSource];
        const itemIds = this.dataGridSource.map((item) => item.id);
        const tableNames = this.dataGridSource.map((item) => item.sourceType);
        console.log('datadeposit', this.dataDeposit);
        const details$ = this.isGroupMode
          ? this.groupInvoiceService.findByItemIdsAndTableNames(itemIds, tableNames)
          : this.guestInvoiceService.indByItemIdsAndTableNames(itemIds, tableNames);
        details$.subscribe((details: any[]) => {
          this.dataGridSource.forEach((item) => {
            const found = details.find(
              (d) => d.itemId === item.id && d.tableName === item.sourceType
            );
            if (found) {
              item.invoiceDetailId = found.id;
              item.guestInvoiceId = found.guestInvoiceId ?? found.groupInvoiceId;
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
    // Cho phép truyền vào object chưa chuẩn hoá: cố gắng chuyển thành mảng
    if (!Array.isArray(groupArray)) {
      let arr: any[] = [];
      if (Array.isArray((groupArray as any)?.reservations)) arr = (groupArray as any).reservations;
      else if (Array.isArray((groupArray as any)?.reservationList)) arr = (groupArray as any).reservationList;
      else if (Array.isArray((groupArray as any)?.items)) arr = (groupArray as any).items;
      else if (groupArray && typeof groupArray === 'object') {
        const vals = Object.values(groupArray).filter((v: any) => v && typeof v === 'object');
        if (vals.every((v: any) => v.rackrate || v.rackRateList || v.packages || v.packageList)) {
          arr = vals as any[];
        }
      }
      if (!arr.length) {
        console.warn('[GROUP PAYMENT] buildGroupDataGrid: không trích được mảng từ dữ liệu', groupArray);
        return;
      }
      groupArray = arr;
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
            paid: paidVal,
          }),
          sourceType: 'TblGuestPackage',
          guestInvoiceId: null,
          resCode: resCode,
          roomNo: roomNo || baseRoom,
          packageId: p.packageId,
        });
      });
    });

    // Fallback pass nếu không thu thập được dữ liệu do tranToId filtering quá chặt
    if (rackratesCombined.length === 0 && packagesCombined.length === 0 && groupArray.length) {
      console.warn('[GROUP PAYMENT] Không có dữ liệu ở pass 1 (tranToId match). Thực hiện pass 2 bỏ qua tranToId để tránh hiển thị rỗng.');
      try {
        groupArray.forEach((entry: any) => {
          const res = entry?.reservation || {};
          const baseRoom = getRoomLabel(entry, res);
          const resCode = res.resCode || res.id || 0;
          const rackList = entry.rackrate || entry.rackRateList || [];
          const packageList = entry.packages || entry.packageList || [];

          rackList.forEach((r: any) => {
            const roomNo = getRoomLabel(entry, res, r);
            const paidVal = r.paid && r.paid > 0 ? r.paid - (r.discount || 0) : r.paid || 0;
            rackratesCombined.push({
              stt: sttCounter++,
              id: r.id || `rack-fb-${resCode}-${sttCounter}`,
              date: r.nightDate,
              paid: paidVal,
              discount: r.discount,
              soHoaDon: r.invoiceId || '',
              amount: r.nightRate || 0,
              currency: this.getCurrencyCodeById(r.currencyId),
              ghiChu: '',
              service: `${roomNo || baseRoom}: Tiền phòng / Room charge`,
              balance: this.calculateBalance({ amount: r.nightRate, discount: r.discount, paid: paidVal }),
              sourceType: 'TblRackRate',
              guestInvoiceId: null,
              resCode: resCode,
              roomNo: roomNo || baseRoom,
            });
          });

          packageList.forEach((p: any) => {
            const roomNo = getRoomLabel(entry, res, p);
            const packageName = this.dataPackages.find((dp) => dp.id === p.packageId)?.name || 'Dịch vụ khác';
            const paidVal = p.totalDue && p.totalDue > 0 ? p.totalDue - (p.discount || 0) : p.totalDue || 0;
            packagesCombined.push({
              stt: sttCounter++,
              id: p.id || `pkg-fb-${resCode}-${sttCounter}`,
              date: p.vDate,
              soHoaDon: '',
              paid: paidVal,
              amount: p.amount || 0,
              discount: p.discount || 0,
              currency: this.getCurrencyCodeById(p.currencyId),
              ghiChu: p.note || '',
              service: `${roomNo || baseRoom}: ${packageName}`,
              balance: this.calculateBalance({ amount: p.amount, discount: p.discount, paid: paidVal }),
              sourceType: 'TblGuestPackage',
              guestInvoiceId: null,
              resCode: resCode,
              roomNo: roomNo || baseRoom,
              packageId: p.packageId,
            });
          });
        });
      } catch (e) {
        console.error('[GROUP PAYMENT] Lỗi fallback pass 2:', e);
      }
    }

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
      const details$ = this.isGroupMode
        ? this.groupInvoiceService.findByItemIdsAndTableNames(itemIds, tableNames)
        : this.guestInvoiceService.indByItemIdsAndTableNames(itemIds, tableNames);
      details$.subscribe((details: any[]) => {
        this.dataGridSource.forEach((item) => {
          const found = details.find(
            (d: any) =>
              d.itemId === item.id && d.tableName === item.sourceType
          );
          if (found) {
            item.invoiceDetailId = found.id;
            item.guestInvoiceId = found.guestInvoiceId ?? found.groupInvoiceId;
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
    if (!this.selectedInvoiceNumber) return;

    const itemIds$ = this.isGroupMode
      ? this.groupId
        ? this.groupInvoiceService.getItemIdsByGroupResIdAndInvoiceNumber(
          this.groupId,
          this.selectedInvoiceNumber
        )
        : null
      : (this.selectedReservation?.id ?? this.reservationId)
        ? this.guestInvoiceService.getItemIdsByGuestResIdAndInvoiceNumber(
          Number(this.selectedReservation?.id ?? this.reservationId ?? 0),
          this.selectedInvoiceNumber
        )
        : null;

    if (!itemIds$) return;

    itemIds$.subscribe({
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

    const delete$ = this.isGroupMode
      ? this.groupInvoiceService.deleteInvoice(idToDelete)
      : this.guestInvoiceService.deleteInvoice(idToDelete);

    delete$.subscribe({
      next: async () => {
        await Swal.fire({ icon: 'success', title: 'Đã xoá', text: 'Hoá đơn đã được xoá.' });
        // Refresh invoice list + related UI
        if (this.isGroupMode) {
          if (this.groupId) {
            this.loadInvoicesByNumber(0);
            this.loadGroupAccountPayment(this.groupId);
          }
        } else {
          const reservationId = Number(this.selectedReservation?.id ?? this.reservationId ?? 0);
          if (reservationId) {
            this.loadInvoicesByNumber(reservationId);
            this.loadPaymentDetailByResId(reservationId);
            this.processDataGridSource();
          }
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
            resId: Number(this.selectedReservation?.id ?? this.reservationId ?? item.resCode ?? 0),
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

      // Lưu dịch vụ (TblGuestPackage) với số tiền đã trừ giảm giá
      const grossAmount = item.amount || 0;
      const discountVal = item.discount || 0;
      const isServiceItem = item.sourceType === 'TblGuestPackage';
      const detailAmount = isServiceItem
        ? Math.max(0, grossAmount - discountVal)
        : grossAmount;
      const detailDiscount = isServiceItem ? 0 : discountVal;
      totalAmount += detailAmount;

      const detail: TblGuestInvoiceDetail = {
        id: item.invoiceDetailId || 0,
        guestInvoiceId: item.guestInvoiceId || 0,
        itemId: item.id,
        amount: detailAmount,
        discount: detailDiscount,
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
      guestResId: Number(this.selectedReservation?.id ?? this.reservationId ?? 0),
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
          resId: Number(this.selectedReservation?.id ?? this.reservationId ?? 0),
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
        resId: Number(this.selectedReservation?.id ?? this.reservationId ?? 0),
        timePayment:
          typeof row.timePayment === 'number'
            ? row.timePayment
            : row.timePayment
              ? new Date(row.timePayment).getTime()
              : new Date().getTime(),
      }));
    }

    const requestData: any = this.isGroupMode
      ? {
        groupInvoiceRequest: {
          id: 0,
          groupResId: this.groupId || 0,
          datePayment: datePayment,
          timePayment: timePayment,
          amount: invoiceAmount,
          discount: invoiceDiscount,
          bankFee: 0,
          vat: 0,
          service: 0,
          currencyId: 2,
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
        },
        groupInvoiceDetailRequest: invoiceDetails.map((d) => ({
          itemId: d.itemId,
          amount: d.amount,
          discount: d.discount,
          itemDate: d.itemDate,
          accountForPaid: d.accountForPaid,
          tableName: d.tableName,
          isVat: d.isVat,
          isService: d.isService,
          nights: d.nights,
          completed: d.completed,
          datePayment: d.datePayment,
          timePayment: d.timePayment,
          currencyId: d.currencyId,
          refNumber: d.refNumber,
          debtDate: d.debtDate,
          debtTime: d.debtTime,
          packageId: d.packageId,
          discountPercent: d.discountPercent,
        })),
        paymentDetailRequest: paymentDetails,
      }
      : {
        guestInvoiceRequest: invoice,
        guestInvoiceDetailRequest: invoiceDetails,
        paymentDetailRequest: paymentDetails,
      };

    const save$ = this.isGroupMode
      ? this.groupInvoiceService.saveGroupInvoice(requestData)
      : this.guestInvoiceService.saveMultipleInvoices(requestData);

    save$.subscribe({
      next: (saveResult: any) => {
        console.log('Lưu thành công');

        // Cập nhật lại danh sách hóa đơn mới nhất trước khi update deposit
        if (this.isGroupMode) {
          this.loadInvoicesByNumber(0);
        } else {
          const reservationId = Number(this.selectedReservation?.id ?? this.reservationId ?? 0);
          if (reservationId) this.loadInvoicesByNumber(reservationId);
        }

        const details$ = this.isGroupMode
          ? this.groupInvoiceService.findByItemIdsAndTableNames(itemIds, tableNames)
          : this.guestInvoiceService.indByItemIdsAndTableNames(itemIds, tableNames);
        details$.subscribe((details: any[]) => {
          this.dataGridSource.forEach((item) => {
            const found = details.find(
              (d) => d.itemId === item.id && d.tableName === item.sourceType
            );
            if (found) {
              item.invoiceDetailId = found.id;
              item.guestInvoiceId = found.guestInvoiceId ?? found.groupInvoiceId;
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
            const updateDeposit$ = this.isGroupMode
              ? this.groupInvoiceService.updateDepositLinkvoiceId(
                depositIds,
                invoiceIdToLink
              )
              : this.guestInvoiceService.updateDepositLinkvoiceId(
                depositIds,
                invoiceIdToLink
              );
            updateDeposit$.subscribe({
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
          const invoiceApi2 = this.isGroupMode ? this.groupInvoiceService : this.guestInvoiceService;
          invoiceApi2.getMaxInvoice().subscribe(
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
    if (!this.isGroupMode || !this.groupId) return;
    const currencyId = this.selectedReservation?.currencyId || null;
    const currencyCode = currencyId ? this.getCurrencyCodeById(currencyId) : '';
    const groupName =
      (this.groupData &&
        (this.groupData.groupName || this.groupData?.group?.groupName)) ||
      (this.groupsInfo &&
        (this.groupsInfo.groupName || this.groupsInfo?.group?.groupName)) ||
      '';

    this.roomPriceData = {
      resCode: this.groupId,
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
      resCode: this.selectedReservation?.id ?? this.reservationId,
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
        code: this.selectedReservation.id ?? this.selectedReservation.resCode,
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
  // In trực tiếp không điều hướng: hiển thị invoice rồi mở hộp thoại in
  print() {
    if (!(this.selectedReservation?.id ?? this.reservationId)) return;
    // Ẩn popup chọn tuỳ chọn in nếu đang mở
    this.isPrintOptionsVisible = false;
    // Chuẩn bị đầy đủ dữ liệu in
    this.prepareInvoicePrintData();
    // Hiển thị khu vực invoice trong template
    this.showInvoice = true;
    this.isPrintingMode = true;
    // Chờ render
    setTimeout(() => {
      try {
        window.print();
      } finally {
        // Sau khi đóng dialog in, ẩn lại nếu không ở chế độ xem trước
        if (!this.isPrintingMode) {
          this.showInvoice = false;
        }
        this.isPrintingMode = false;
      }
    }, 50);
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
    this.print();
  }

  // Chuẩn hoá dữ liệu cho component app-invoice-print
  private prepareInvoicePrintData() {
    const reservation = this.selectedReservation || {};
    const itemsSource = (this.dataGridSource || []).map((it: any) => {
      // Suy luận các trường có thể khác tên trong nguồn dữ liệu
      const amount = Number(it.amount ?? it.totalAmount ?? 0);
      const discount = Number(it.discount ?? it.totalDiscount ?? 0);
      const paid = Number(it.paid ?? it.totalDue ?? 0);
      const balanceCalc = amount - discount - paid;
      // Phí dịch vụ / VAT có thể chưa tồn tại -> lấy 0 hoặc cố gắng suy luận
      const serviceCharge = Number(
        it.serviceCharge || it.serviceChargeAmount || it.sc || 0
      );
      const vatTax = Number(it.vat || it.tax || it.vatTax || 0);

      const service = it.service || '';
      const roomNo =
        it.roomNo ||
        it.room?.roomNo ||
        (typeof service === 'string' && service.includes(':')
          ? (service.split(':')[0] || '').trim()
          : undefined);

      return {
        date: it.date || reservation.arrivalDate || new Date(),
        refNo: it.soHoaDon || it.invoiceDetailId || '',
        service,
        roomNo,
        sourceType: it.sourceType,
        resCode: it.resCode,
        amount,
        discount,
        paid,
        balance: typeof it.balance === 'number' ? it.balance : balanceCalc,
        serviceCharge,
        vatTax,
      };
    });

    this.invoiceData = {
      invoiceNo: this.invoiceNumber || '',
      taxCode: reservation.taxCode || '',
      cashier: 'Cashier', // có thể thay bằng user đăng nhập nếu có
      departureTime: reservation.departureTime || '',
      invoiceDate: new Date(),
      items: itemsSource,
    };

    // Ensure grouped print data is always available when the option is enabled.
    this.invoiceDataGrouped = this.isRoomChargeGrouped
      ? {
        ...this.invoiceData,
        items: this.groupRoomChargesForPrint(itemsSource),
      }
      : this.invoiceData;

    this.invoicePayment = {
      guestFirstName: reservation.guestFirstName || '',
      resCode: reservation.resCode || '',
      company: this.getCompanyName(reservation.companyId) || '',
      arrivalDate: reservation.arrivalDate || null,
      departureDate: reservation.departureDate || null,
      address: reservation.address || '',
      NoGuest: reservation.noAdults || 1,
      roomNo: reservation.roomNo || '',
      paymentMethod: this.dataPayment?.find(p => p.id === this.paymentForm.get('paymentId')?.value)?.name || '',
    };

    const depositTotal = (this.dataDeposit || []).reduce((s: number, d: any) => s + (Number(d.amount) || 0), 0);
    this.invoiceDeposit = { totalDeposit: depositTotal };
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

  groupRoomChargesForPrint(items: any[] = this.invoiceData?.items || []) {
    if (!Array.isArray(items) || items.length === 0) return [];

    const isRoomCharge = (item: any) =>
      item?.sourceType === 'TblRackRate' ||
      !!(
        item?.service &&
        /room\s*charge|ti\s*\u1ec1n\s*ph\u00f2ng/i.test(String(item.service))
      );

    const getRoomKey = (item: any) => {
      const byField = item?.roomNo || item?.room?.roomNo;
      if (byField) return String(byField).trim();
      const svc = item?.service;
      if (typeof svc === 'string' && svc.includes(':')) {
        const prefix = (svc.split(':')[0] || '').trim();
        return prefix || '---';
      }
      // Fallback: avoid collapsing everything into a single bucket
      const fallback = item?.resCode != null ? String(item.resCode).trim() : '';
      return fallback ? `RES-${fallback}` : '---';
    };

    const roomChargeItems = items.filter(isRoomCharge);
    const otherItems = items.filter((it) => !isRoomCharge(it));

    // If there's nothing to group, return original list.
    if (roomChargeItems.length === 0) return items;

    // Group room charge items by roomNo (per-room) so group reservations don't collapse into one.
    const groups: Record<string, any> = {};
    for (const item of roomChargeItems) {
      const roomKey = getRoomKey(item);
      if (!groups[roomKey]) {
        groups[roomKey] = {
          roomNo: roomKey,
          date: item.date,
          refNo: item.refNo || '',
          service: `${roomKey}: Tiền phòng / Room charge`,
          nights: 0,
          nightRate: 0,
          amount: 0,
          discount: 0,
          paid: 0,
          balance: 0,
          serviceCharge: 0,
          vatTax: 0,
        };
      }
      groups[roomKey].nights += 1;
      groups[roomKey].amount += Number(item.amount || 0);
      groups[roomKey].discount += Number(item.discount || 0);
      groups[roomKey].paid += Number(item.paid || 0);
      groups[roomKey].balance += Number(item.balance || 0);
      groups[roomKey].serviceCharge += Number(item.serviceCharge || 0);
      groups[roomKey].vatTax += Number(item.vatTax || 0);
    }

    const groupedRows = Object.values(groups).map((g: any) => ({
      ...g,
      nightRate: g.nights ? g.amount / g.nights : 0,
    }));

    // Keep other services + replace room charge lines with grouped rows.
    return [...otherItems, ...groupedRows];
  }

  onGroupRoomChargeCheckboxChanged(checked: boolean) {
    this.isRoomChargeGrouped = checked;
    // If invoiceData isn't prepared yet (user ticks option before pressing Print),
    // just defer grouping until `prepareInvoicePrintData()` runs.
    if (!this.invoiceData) {
      this.invoiceDataGrouped = undefined;
      return;
    }

    this.invoiceDataGrouped = checked
      ? {
        ...this.invoiceData,
        items: this.groupRoomChargesForPrint(this.invoiceData.items),
      }
      : this.invoiceData;
  }

  onPaymentRowsChange(rows: any[]) {
    this.paymentRows = rows;
  }

  onExit() {
    this.routerService.back();
  }
  // DevExtreme custom summary handler để tránh cảnh báo E1026 nếu có summaryType='custom'
  calculateCustomSummary(e: any) {
    if (e.summaryProcess === 'start') {
      e.totalValue = 0;
    }
    if (e.summaryProcess === 'calculate') {
      // Cố gắng lấy thuộc tính balance nếu object, nếu là số thì cộng trực tiếp
      const val = typeof e.value === 'number' ? e.value : (e.value?.balance ?? 0);
      if (typeof val === 'number') e.totalValue += val;
    }
    if (e.summaryProcess === 'finalize') {
      // Không cần xử lý thêm
    }
  }

  // Getter an toàn cho template để đọc giới tính mà không văng lỗi
  get safeGender(): string {
    return this.selectedReservation?.gender || this.selectedReservation?.guest?.gender || '';
  }

  ngOnDestroy(): void {
    // When the user leaves this page/component, do not keep group-payment context
    // in sessionStorage, otherwise it will leak into other screens.
    this.clearGroupPaymentContext();
  }
}
