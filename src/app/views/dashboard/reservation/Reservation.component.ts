import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import { EventEmitter, Output } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';

import { ChangeDetectorRef } from '@angular/core';
import { ReservationsService } from '../../../_services/reservations.service';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblGuestType } from '../../../model/TblGuestType';
import { TblBorderGate } from '../../../model/TblBorderGate';
import { ActivatedRoute } from '@angular/router';
import { TblNationality } from '../../../model/TblNationality';
import { catchError, of, tap } from 'rxjs';
import * as moment from 'moment';
import Swal from 'sweetalert2';
import { DxDataGridComponent } from 'devextreme-angular';
import { RoomsService } from '../../../_services/rooms.service';
import { TblRooms } from '../../../model/tblRooms';
import { TblPaymentOptions } from '../../../model/TblPaymentOptions';
import { TblCreditCard } from '../../../model/TblCreditCard';
import { TblRateType } from '../../../model/TblRateType';
import { TblDiscounts } from '../../../model/tblDiscounts';
import { HorizontalAlignment } from 'devextreme/common';
import { TblBookingSource } from 'src/app/model/TblBookingSource';
import { TblRegion } from 'src/app/model/TblRegion';
import { TblCompanies } from 'src/app/model/TblCompanies';
import { TblDepositPayment } from 'src/app/model/TblDepositPayment';
import { TblVisaType } from 'src/app/model/TblVisaType';
import { TblVisaOffice } from 'src/app/model/TblVisaOffice';
import { TblGuests } from 'src/app/model/tblGuests';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { RouterService } from 'src/app/_services/router.service';

@Component({
  selector: 'app-reservation',
  templateUrl: './Reservation.component.html',
  styleUrls: ['.../../../GroupReservation/groupReservation.component.scss'],
  // styleUrls: ['./Reservation.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationComponent implements OnInit, OnDestroy {
  [x: string]: any;
  @Output() bookingSuccess = new EventEmitter<any>();
  form: FormGroup;
  private readonly DEBUG_RESERVATION = true;
  private autoActionHandled = false;
  flgView: number = 0;
  private backendFlgView: number = 0;
  private readonly RES_LOCK_PREFIX = 'reservationEditLock:';
  private readonly RES_OVERRIDE_PREFIX = 'reservationEditOverride:';
  private readonly RES_LOCK_TTL_MS = 30_000;
  private readonly RES_LOCK_HEARTBEAT_MS = 5_000;
  private readonly tabInstanceId: string;
  private lockHeartbeatHandle: any = null;
  private lockResCode: number | null = null;
  private lastLoadedResCode: number | null = null;
  private disabledByViewMode: boolean = false;
  rooms: TblRooms[] = [];
  allRooms: TblRooms[] = [];
  isCheckInTicked = false;
  isEditGuestModalOpen: boolean = false;
  editGuestForm: FormGroup;
  @ViewChild('grid', { static: false }) grid!: DxDataGridComponent;
  guests: any[] = [];
  selectedGuestIndex: number | null = null;
  selectedRowKeys: number[] = [];
  isFindCustomerModalOpen = false;
  popupVisible = false;
  isPopupVisible = false;
  showDepositDialog = false;
  selectedGuest: any = null;
  selectedRoom: number | null = null;
  selectedRoomId: number | null = null;
  isCheckInCheckboxDisabled: false;
  isRoomDropdownOpened = false;
  isUpdate = false;
  minDate: Date = new Date();
  savedRackRateDetails: any[] = [];
  rackRateData: any[] = [];
  currentRoomInfo: any;
  birthdayDisplay: string = '';
  birthdayDate: Date | null = null;
  roomColumns = [
    {
      dataField: 'roomNo',
      caption: 'Phòng số',
      alignment: 'left' as HorizontalAlignment,
    },
    { dataField: 'roomTypeName', caption: 'Loại phòng' },
    {
      dataField: 'status',
      caption: 'Trạng thái',
      calculateCellValue: (rowData: any) => {
        if (this.currentRoomInfo && rowData.id === this.currentRoomInfo.id) {
          return 'Đang được chọn';
        }
        return 'Còn trống';
      },
    },
  ];
  isRoomSelectionDisabled: boolean = false;
  selectedPaymentType: any;
  selectedCreditCard: any;
  // 👇 Khai báo rõ để tránh lỗi TS4111
  initialCreditCardId: number | null = null;

  initialCardInfo: {
    cardNumber: string;
    cvv: string;
    expireDate: Date | null;
  } = {
      cardNumber: '',
      cvv: '',
      expireDate: null,
    };

  private handleAutoActionFromPayload(decoded: any) {
    try {
      if (this.autoActionHandled) return;
      const action = decoded?.action;
      if (action !== 'checkin') return;
      this.autoActionHandled = true;

      const status = Number(this.form?.get('status')?.value);
      if (status === 3) {
        this.router.back();
        return;
      }

      const arrivalDate = this.form?.get('arrivalDate')?.value;
      if (!arrivalDate) {
        Swal.fire({
          icon: 'info',
          title: 'Không thể check-in',
          text: 'Thiếu ngày đến để check-in.',
        }).then(() => this.router.back());
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const arrival = new Date(arrivalDate);
      arrival.setHours(0, 0, 0, 0);
      if (arrival > today) {
        Swal.fire({
          icon: 'info',
          title: 'Không thể check-in',
          text: 'Không thể check-in trước ngày đến.',
        }).then(() => this.router.back());
        return;
      }

      this.isCheckInTicked = true;
      setTimeout(() => this.onCapNhat(true), 0);
    } catch {
      // ignore
    }
  }
  totalPaid: number = 0;
  previousRoomId: number | null = null; // Lưu lại phòng trước đó
  previousArrivalDate: Date | null = null; // Lưu ngày đến trước đó
  previousDepartureDate: Date | null = null; // Lưu ngày đi trước đó
  previousNights: number | null = null; // Lưu số đêm trước đó
  skipRateTypeChange = false;
  cost: number = 0;
  code: string = '';
  rateTypeId!: number;
  discount: number = 0;
  priceDiscount: number = 0;
  isManualDiscount = false;
  dataMarketSource: { id: number | undefined; name: string | undefined }[] = [];
  dataGuestType: { id: number | undefined; name: string | undefined }[] = [];
  dataBorderGate: { id: number | undefined; name: string | undefined }[] = [];
  dataNationality: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: {
    id: number | undefined;
    name: string | undefined;
    isDefault?: number;
  }[] = [];
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataRateType: { id: number | undefined; name: string | undefined }[] = [];
  dataDiscount: {
    id: number | undefined;
    name: string | undefined;
    discount: number | undefined;
    isDefault?: number;
  }[] = [];
  dataRegion: { id: number | undefined; name: string | undefined }[] = [];
  dataCompanies: { id: number | undefined; name: string | undefined }[] = [];
  dataBookingSource: { id: number | undefined; name: string | undefined }[] =
    [];
  dataVisaOffice: { id: number | undefined; name: string | undefined }[] = [];
  dataVisaType: { id: number | undefined; name: string | undefined }[] = [];
  dataCurrency: { id: number | undefined; code: string | undefined }[] = [];
  isTodayArrival = false;
  totalDepositPaid: number = 0;
  depositPayments: TblDepositPayment[] = [];
  originalRackRateData: any[] = [];
  roomTypes: any[] = [];
  
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private cdRef: ChangeDetectorRef,
    private roomsService: RoomsService,
    private reservationsService: ReservationsService,
    private router: RouterService
  ) {
    const existingTabId = sessionStorage.getItem('reservationTabInstanceId');
    this.tabInstanceId =
      existingTabId || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    if (!existingTabId) {
      sessionStorage.setItem('reservationTabInstanceId', this.tabInstanceId);
    }

    this.form = this.fb.group({
      resCode: [''],
      firstName: [''],
      guestId: [''],
      roomNo: ['1'],
      status: [1],
      gender: [''],
      tenVN: [false],
      identifyNo: [''],
      loaiGiayTo: ['D'],
      noiCap: [''],
      mienThiThuc: [false],
      ngayNhapCanh: [''],
      quaCuaKhau: [''],
      phieuXNC: [''],
      hanTamTru: [''],
      ghiChu: [''],
      theTT: [''],
      loaiKhach: [''],
      arrivalDate: [],
      departureDate: [],
      nights: [''],
      roomId: [null, Validators.required],
      noBreakfast: [''],
      id: [null],
      guest: this.fb.group({
        id: [null],
        firstName: [''],
        lastName: [''],
        guestTypeId: [''],
        gender: [''],
        phone: [''],
        job: [''],
        mail: ['', [Validators.email]],
        personType: [''],
        nationalityId: [''],
        birthday: [''],
        visaOfficeId: [null],
        visaTypeId: [null],
        address: [''],
        identifyRegionId: [null],
        visaNo: [''],
        visaFromDate: [null],
        inVietnamToDate: [null],
        visaToDate: [null],
        borderGateId: [null],
        visaFree: [''],
        xncNo: [''],
        note: [''],
        identifyNo: [''],
        arrivalDate: [],
        departureDate: [],
      }),
      guests: this.fb.array([
        this.createGuest({
          daiDien: true,
          firstName: '',
          gender: 'Nam',
          idNumber: '',
          birthday: '',
          nationalityId: '',
          address: '',
          job: '',
          phone: '',
          mail: '',
          note: '',
          guestTypeId: '',
          visaNo: '',
          visaFromDate: '',
          visaToDate: '',
          visaFree: '',
          xncNo: '',
          identifyNo: '',
          personType: 'Người lớn',
          borderGateId: '',
          inVietnamToDate: '',
          identifyRegionId: '',
          visaOfficeId: '',
          visaTypeId: '',
          arrivalDate: '',
          departureDate: '',
        }), // Người đại diện mặc định
      ]),
      linkGuests: this.fb.array([this.createLinkGuest()]),
      marketSourceId: [null],
      noAdults: [1],
      noChildren: [0],
      fromDate: [null],
      discountAmount: [null],
      toDate: [null],
      guestTypeId: [null],
      arrivalTime: [''],
      departureTime: [''],
      extraBedQty: [null],
      extraBedPrice: [null],
      extras: [''],
      extraPersonQty: [null],
      extraPersonPrice: [null],
      extrasPerson: [''],
      rateTypeId: [null],
      nightRate: [null],
      totalRate: [null],
      currencyId: [null],
      discountId: [null],
      discount: [null],
      depositPaid: [null],
      tax: [null],
      note: [''],
      companyId: [null],
      hiddenRate: [null],
      bookingSourceId: [null],
      confirmNum: [null],
      earlyCheckIn: [''],
      lateCheckOut: [null],
      isBreakfast: [0],
      isConfirmed: [''],
      vehicleRegisId: [null],
      referralId: [null],
      bookerId: [null],
      commission: [null],
      vat: [null],
      service: [null],
      createdDate: [null],
      updatedDate: [null],
      cancelNote: [''],
      deleteNote: [''],
      checkInDate: [null],
      checkOutDate: [null],
      groupResId: [null],
      groupCode: [''],
      groupNote: [''],
      groupId: [null],
      payment: this.fb.group({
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
      }),
    });
  }
  ngOnInit(): void {
    window.addEventListener('storage', this.onStorageEvent);
    this.initForm();
    this.handleRouteParamsSafe();
    this.loadMasterData();
    this.listenToReservationChanges();
    this.selectDefaultRepresentative();
    this.listenToFormChanges();
    this.updateGuestList();
  }

  ngOnDestroy(): void {
    window.removeEventListener('storage', this.onStorageEvent);
    this.releaseReservationLock();
  }

  @HostListener('window:beforeunload')
  handleBeforeUnload() {
    // Khi reload/refresh, nếu xóa lock ở đây sẽ tạo race-condition:
    // tab khác có thể giành lock trong lúc tab hiện tại đang reload.
    // Vì tab này giữ nguyên `tabInstanceId` (sessionStorage), giữ lock lại là an toàn.
    // Chỉ cần dừng heartbeat; lock sẽ tự hết hạn theo TTL nếu tab bị đóng/crash.
    try {
      this.stopReservationLockHeartbeat();
      this.refreshReservationLock();
    } catch { }
  }

  initForm() {
    this.editGuestForm = this.fb.group({
      arrivalDate: [null, Validators.required],
      departureDate: [null, Validators.required],
    });
  }

  loadMasterData() {
    this.loadMarketSources();
    this.loadGuestType();
    this.loadBorderGate();
    this.loadNationality();
    this.loadPaymentOption();
    this.loadRateType();
    this.loadDiscount();
    this.loadBookingSource();
    this.loadCompanies();
    this.loadVisaOffice();
    this.loadVisaType();
    this.loadCurrency();
  }

  handleRouteParamsSafe() {
    this.route.paramMap.subscribe((paramMap) => {
      const payload = paramMap.get('payload');
      if (payload) {
        let decoded: any = null;
        try {
          const json = this.base64UrlDecodeToString(payload);
          decoded = JSON.parse(json);
        } catch { }
        if (
          decoded &&
          decoded.resCode !== undefined &&
          decoded.resCode !== null
        ) {
          const resCode = Number(decoded.resCode);
          const arrivalDate = decoded.arrival
            ? new Date(decoded.arrival)
            : null;
          const departureDate = decoded.departure
            ? new Date(decoded.departure)
            : null;
          const roomIdFromPath = decoded.roomId ? Number(decoded.roomId) : null;

          this.loadReservationData(resCode).subscribe({
            next: () => {
              if (arrivalDate && departureDate) {
                const nights = this.calculateNights(arrivalDate, departureDate);
                this.form.patchValue(
                  {
                    resCode,
                    arrivalDate,
                    departureDate,
                    roomId: roomIdFromPath ?? this.form.get('roomId')?.value,
                    nights: isNaN(nights) ? 0 : nights,
                  },
                  { emitEvent: false }
                );
                const guestsArray = this.form.get('guests') as FormArray;
                if (guestsArray && guestsArray.length > 0) {
                  guestsArray.at(0).patchValue({ arrivalDate, departureDate });
                }
                this.getAvailableRooms(false);
                this.isTodayArrival = this.checkIfToday(arrivalDate);
                if (this.form.get('status')?.value === 3)
                  this.isCheckInTicked = true;
                this.previousArrivalDate = arrivalDate;
                this.previousDepartureDate = departureDate;
                this.previousNights = nights;
                this.previousRoomId = roomIdFromPath || ('' as any);
              } else {
                this.applyHintsFromSession(resCode);
              }

              this.handleAutoActionFromPayload(decoded);
            },
            error: () => {
              if (arrivalDate && departureDate) {
                const nights = this.calculateNights(arrivalDate, departureDate);
                this.form.patchValue(
                  {
                    resCode,
                    arrivalDate,
                    departureDate,
                    roomId: roomIdFromPath ?? this.form.get('roomId')?.value,
                    nights: isNaN(nights) ? 0 : nights,
                  },
                  { emitEvent: false }
                );
                const guestsArray = this.form.get('guests') as FormArray;
                if (guestsArray && guestsArray.length > 0) {
                  guestsArray.at(0).patchValue({ arrivalDate, departureDate });
                }
                this.getAvailableRooms(false);
                this.isTodayArrival = this.checkIfToday(arrivalDate);
                if (this.form.get('status')?.value === 3)
                  this.isCheckInTicked = true;
                this.previousArrivalDate = arrivalDate;
                this.previousDepartureDate = departureDate;
                this.previousNights = nights;
                this.previousRoomId = roomIdFromPath || ('' as any);
              } else {
                this.applyHintsFromSession(resCode);
              }

              this.handleAutoActionFromPayload(decoded);
            },
          });
          return;
        }
      }
      const code = paramMap.get('resCode');
      if (code) {
        // Try decode Base64URL first, fallback to numeric parsing
        const resCode = this.decodeResCode(code);
        const arrivalParam = paramMap.get('arrival');
        const departureParam = paramMap.get('departure');
        const roomParam = paramMap.get('roomId');
        let arrivalDate: Date | null = null;
        let departureDate: Date | null = null;
        let roomIdFromPath: number | null = null;
        try {
          if (arrivalParam)
            arrivalDate = new Date(this.base64UrlDecodeToString(arrivalParam));
          if (departureParam)
            departureDate = new Date(
              this.base64UrlDecodeToString(departureParam)
            );
          if (roomParam) {
            const roomStr = this.base64UrlDecodeToString(roomParam);
            const roomNum = Number(roomStr);
            if (!isNaN(roomNum)) roomIdFromPath = roomNum;
          }
        } catch { }

        this.loadReservationData(resCode).subscribe({
          next: () => {
            if (arrivalDate && departureDate) {
              const nights = this.calculateNights(arrivalDate, departureDate);
              this.form.patchValue(
                {
                  resCode,
                  arrivalDate,
                  departureDate,
                  roomId: roomIdFromPath ?? this.form.get('roomId')?.value,
                  nights: isNaN(nights) ? 0 : nights,
                },
                { emitEvent: false }
              );
              const guestsArray = this.form.get('guests') as FormArray;
              if (guestsArray && guestsArray.length > 0) {
                guestsArray.at(0).patchValue({ arrivalDate, departureDate });
              }
              this.getAvailableRooms(false);
              this.isTodayArrival = this.checkIfToday(arrivalDate);
              if (this.form.get('status')?.value === 3)
                this.isCheckInTicked = true;
              this.previousArrivalDate = arrivalDate;
              this.previousDepartureDate = departureDate;
              this.previousNights = nights;
              this.previousRoomId = roomIdFromPath || ('' as any);
            } else {
              this.applyHintsFromSession(resCode);
            }
          },
          error: () => {
            if (arrivalDate && departureDate) {
              const nights = this.calculateNights(arrivalDate, departureDate);
              this.form.patchValue(
                {
                  resCode,
                  arrivalDate,
                  departureDate,
                  roomId: roomIdFromPath ?? this.form.get('roomId')?.value,
                  nights: isNaN(nights) ? 0 : nights,
                },
                { emitEvent: false }
              );
              const guestsArray = this.form.get('guests') as FormArray;
              if (guestsArray && guestsArray.length > 0) {
                guestsArray.at(0).patchValue({ arrivalDate, departureDate });
              }
              if (arrivalDate && departureDate) this.getAvailableRooms(false);
              this.isTodayArrival = this.checkIfToday(arrivalDate);
              if (this.form.get('status')?.value === 3)
                this.isCheckInTicked = true;
              this.previousArrivalDate = arrivalDate;
              this.previousDepartureDate = departureDate;
              this.previousNights = nights;
              this.previousRoomId = roomIdFromPath || ('' as any);
            } else {
              this.applyHintsFromSession(resCode);
            }
            this.cdr.markForCheck();
          },
        });
        return; // do not process legacy params when route param present
      }
      // Fallback to legacy
      this.handleQueryParams();
      this.cdr.markForCheck();
    });
  }

  private decodeResCode(input: string): number {
    try {
      const json = this.base64UrlDecodeToString(input);
      const maybeNum = Number(json);
      if (!isNaN(maybeNum)) return maybeNum;
      try {
        const parsed = JSON.parse(json);
        const asNum = Number(parsed);
        if (!isNaN(asNum)) return asNum;
      } catch {
        // not JSON, ignore
      }
    } catch {
      // ignore and fallback
    }
    // Fallback: try parse as plain number
    const n = Number(input);
    return isNaN(n) ? 0 : n;
  }

  private base64UrlDecodeToString(input: string): string {
    // Convert Base64URL to Base64 and restore padding
    let b64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = (4 - (b64.length % 4)) % 4;
    if (pad) b64 = b64 + '='.repeat(pad);
    const binary = atob(b64);
    // Convert binary string to UTF-8 string
    return decodeURIComponent(escape(binary));
  }

  handleQueryParams() {
    this.route.queryParams.subscribe((params) => {
      if (!params) return;

      const resCode = params['resCode'];
      this.loadReservationData(resCode).subscribe(() => {
        if (arrivalDate && departureDate) this.getAvailableRooms(false);
      });
      const arrivalDate = params['arrivalDate']
        ? new Date(params['arrivalDate'])
        : null;
      const departureDate = params['departureDate']
        ? new Date(params['departureDate'])
        : null;
      const nights = this.calculateNights(arrivalDate, departureDate);
      this.form.patchValue({
        resCode: resCode || '',
        arrivalDate,
        departureDate,
        roomId: params['roomId'] || '',
        nights: isNaN(nights) ? 0 : nights,
      });
      // console.log('nights', nights);
      // Cập nhật arrivalDate và departureDate cho guest đầu tiên
      const guestsArray = this.form.get('guests') as FormArray;
      if (guestsArray && guestsArray.length > 0) {
        guestsArray.at(0).patchValue({
          arrivalDate,
          departureDate,
        });
      }
      if (arrivalDate && departureDate) this.getAvailableRooms(false);

      // Sau khi patch xong thì kiểm tra ngày hôm nay
      this.isTodayArrival = this.checkIfToday(arrivalDate);

      // Nếu status là 3 thì auto tick check-in
      if (this.form.get('status')?.value === 3) {
        this.isCheckInTicked = true;
      }

      // Gán các giá trị trước đó
      this.previousArrivalDate = arrivalDate;
      this.previousDepartureDate = departureDate;
      this.previousNights = nights;
      this.previousRoomId = params['roomId'] || '';
      this.previousNights = nights;
      this.previousRoomId = params['roomId'] || '';
      this.cdr.markForCheck();
    });
  }
  selectSearchGuest(guest: any) {
    console.log(guest);
  }
  private applyHintsFromSession(resCode: number) {
    try {
      const token = sessionStorage.getItem(`resHints:${resCode}`);
      if (!token) return;
      const json = this.base64UrlDecodeToString(token);
      const hints = JSON.parse(json);
      const arrivalDate = hints.arrivalDate
        ? new Date(hints.arrivalDate)
        : null;
      const departureDate = hints.departureDate
        ? new Date(hints.departureDate)
        : null;
      const nights = this.calculateNights(arrivalDate, departureDate);

      this.form.patchValue(
        {
          resCode,
          arrivalDate,
          departureDate,
          roomId: hints.roomId ?? this.form.get('roomId')?.value,
          nights: isNaN(nights) ? 0 : nights,
        },
        { emitEvent: false }
      );

      const guestsArray = this.form.get('guests') as FormArray;
      if (guestsArray && guestsArray.length > 0) {
        guestsArray.at(0).patchValue({ arrivalDate, departureDate });
      }

      if (arrivalDate && departureDate) this.getAvailableRooms(false);
      this.isTodayArrival = this.checkIfToday(arrivalDate);
      if (this.form.get('status')?.value === 3) {
        this.isCheckInTicked = true;
      }
      this.previousArrivalDate = arrivalDate;
      this.previousDepartureDate = departureDate;
      this.previousNights = nights;
      this.previousRoomId = hints.roomId || '';

      // Keep hints in sessionStorage so they persist across reloads.
      // If you want to clear them after saving or navigating, we can remove this later explicitly.
    } catch {
      // ignore
    }
  }

  listenToReservationChanges() {
    // Đã chuyển auto-fill sang blur, không còn lắng nghe valueChanges ở đây

    this.roomsService.getRooms().subscribe((data) => {
      this.allRooms = data;
      // Khi tạo mới chưa có ngày đến/đi, danh sách phòng trống → hiển thị tất cả phòng để chọn
      if (!this.rooms || this.rooms.length === 0) {
        this.rooms = [...this.allRooms];
      }
      this.cdr.markForCheck();
    });

    this.form.get('roomId')?.valueChanges.subscribe((value) => {
      if (value === null || value === undefined || value === '') {
        if (this.previousRoomId !== null && this.previousRoomId !== undefined) {
          this.form
            .get('roomId')!
            .setValue(this.previousRoomId, { emitEvent: false });
        }
        return;
      }

      const inputRoomId = +value;

      const existsInAllRooms = this.allRooms?.some(
        (room) => room.id === inputRoomId
      );
      const existsInAvailableRooms = this.rooms?.some(
        (room) => room.id === inputRoomId
      );

      if (!existsInAllRooms) {
        Swal.fire({
          icon: 'warning',
          showCancelButton: true,
          title: 'Phòng không tồn tại!',
          text: 'Hãy chọn phòng có trong danh sách.',
          confirmButtonText: 'Có',
          cancelButtonText: 'Không',
          confirmButtonColor: '#3498db',
        }).then((result) => {
          if (result.isConfirmed) {
            // Mở dropdown chọn phòng
            this.form
              .get('roomId')!
              .setValue(this.previousRoomId, { emitEvent: false });
            this.isRoomDropdownOpened = true;
          } else {
            // Khôi phục lại phòng trước đó
            this.form
              .get('roomId')!
              .setValue(this.previousRoomId, { emitEvent: false });
          }
        });
      } else if (!existsInAvailableRooms) {
        Swal.fire({
          icon: 'warning',
          title: 'Phòng không còn trống!',
          showCancelButton: true,
          text: 'Hãy chọn phòng có trong danh sách.',
          confirmButtonText: 'Có',
          cancelButtonText: 'Không',
          confirmButtonColor: '#3498db',
        }).then((result) => {
          if (result.isConfirmed) {
            // Mở dropdown chọn phòng
            this.form
              .get('roomId')!
              .setValue(this.previousRoomId, { emitEvent: false });
            this.isRoomDropdownOpened = true;
          } else {
            // Khôi phục lại phòng trước đó
            this.form
              .get('roomId')!
              .setValue(this.previousRoomId, { emitEvent: false });
          }
        });
      } else {
        this.previousRoomId = value;
        this.handleFormChange('roomId');
      }
    });

    this.form.get('arrivalDate')?.valueChanges.subscribe((date) => {
      this.isTodayArrival = this.checkIfToday(date);
      const status = this.form.get('status')?.value;

      if (status === 3 && this.isTodayArrival) {
        this.isCheckInTicked = true;
      } else if (!this.isTodayArrival) {
        if (this.isCheckInTicked) {
          this.isCheckInTicked = false;
        }
        // Nếu đang ở trạng thái check-in thì chuyển về trạng thái phù hợp
        if (status === 3) {
          if (this.totalDepositPaid > 0) {
            this.form.get('status')?.setValue(2);
          } else {
            this.form.get('status')?.setValue(1);
          }
        }
      } else {
        // Nếu arrivalDate là hôm nay và status là 3 thì tự động tick lại
        this.isCheckInTicked = status === 3;
      }
      this.handleFormChange('arrivalDate');
    });

    this.form
      .get('nights')
      ?.valueChanges.subscribe(() => this.handleFormChange('nights'));
    this.form
      .get('departureDate')
      ?.valueChanges.subscribe(() => this.handleFormChange('departureDate'));
    this.form.get('isBreakfast')?.valueChanges.subscribe((checked: boolean) => {
      const noBreakfastControl = this.form.get('noBreakfast');
      this.form
        .get('isBreakfast')
        ?.setValue(checked ? 1 : 0, { emitEvent: false });

      if (checked) {
        const noAdults = this.form.get('noAdults')?.value || 0;
        const noChildren = this.form.get('noChildren')?.value || 0;
        const total = noAdults + noChildren;

        noBreakfastControl?.setValue(total);
        noBreakfastControl?.enable();
      } else {
        noBreakfastControl?.reset();
        noBreakfastControl?.disable();
      }
    });

    this.form
      .get('guest.visaFree')
      ?.valueChanges.subscribe((isVisaFree: boolean) => {
        const guestGroup = this.form.get('guest');

        if (isVisaFree) {
          guestGroup?.get('visaNo')?.disable();
          guestGroup?.get('visaTypeId')?.disable();
          guestGroup?.get('visaOfficeId')?.disable();
        } else {
          guestGroup?.get('visaNo')?.enable();
          guestGroup?.get('visaTypeId')?.enable();
          guestGroup?.get('visaOfficeId')?.enable();
        }
      });
    this.form.get('discountAmount')?.valueChanges.subscribe(() => {
      if (this.isManualDiscount) {
        this.updateRackRateDiscountsManual();
      }
    });
  }

  validateRoomSelection: (e: any) => boolean = () => true;
  get paymentForm(): FormGroup {
    return this.form.get('payment') as FormGroup;
  }

  checkIfToday(date: any): boolean {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() <= today.getTime();
  }
  loadDepositPayments = async (resCode: number) => {
    return await this.reservationsService
      .getReservationWithGuests(resCode)
      .subscribe(
        (data: any) => {
          this.depositPayments = data.depositPayment || [];
          this.totalDepositPaid = this.depositPayments.reduce(
            (sum, p) => sum + (p.amount || 0),
            0
          );
        },
        (error) => {
          console.error('Lỗi khi tải dữ liệu deposit payments:', error);
        }
      );
  };
  loadReservationData(resCode: number) {
    return this.reservationsService.getReservationWithGuests(resCode).pipe(
      tap(
        (data: any) => {
          if (data && data.reservation) {
            const reservation = data.reservation;

            // Backend flgView chỉ để debug/đối chiếu, không dùng để khóa đa-tab.
            const flgViewRaw = (reservation as any)?.flgView;
            this.backendFlgView =
              flgViewRaw === 1 || flgViewRaw === '1' ? 1 : 0;

            if (this.DEBUG_RESERVATION) {
              console.groupCollapsed(
                `[Reservation] loadReservationData(${resCode}) API payload`
              );
              console.log('reservation:', reservation);
              console.log('flgView:', (reservation as any)?.flgView);
              console.log('backendFlgView:', this.backendFlgView);
              console.log('arrivalDate raw:', reservation?.arrivalDate);
              console.log('departureDate raw:', reservation?.departureDate);
              console.groupEnd();
            }

            this.depositPayments = data.depositPayment || [];
            this.totalDepositPaid = this.depositPayments.reduce(
              (sum, p) => sum + (p.amount || 0),
              0
            );

            let guests = data.guests.map((guest: any) => ({
              ...guest,
              personType: guest.personType || 'Người lớn',
            }));
            const linkGuests = data.linkGuests || [];
            const linkPayment = data.linkPayment || {};
            this.roomTypes = data.roomTypes || [];
            // console.log('linkGuests', linkGuests);
            guests = guests.map((guest: any, index: number) => {
              const linkGuest = linkGuests.find(
                (link: any) => link.guestId === guest.id
              );

              // Hàm format ngày sang chuỗi dd/MM/yyyy
              function formatDateToString(date: Date | null): string {
                if (!date) return '';
                const dd = String(date.getDate()).padStart(2, '0');
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const yyyy = date.getFullYear();
                return `${dd}/${mm}/${yyyy}`;
              }

              return {
                ...guest,
                gender:
                  guest.gender === 1
                    ? 'Nam'
                    : guest.gender === 2
                      ? 'Nữ'
                      : 'Không xác định',
                daiDien: linkGuest && linkGuest.manager == 1,
                visaFromDate: linkGuest ? linkGuest.visaFromDate : null,
                xncNo: linkGuest ? linkGuest.xncNo : null,
                inVietnamToDate: linkGuest ? linkGuest.inVietnamToDate : null,
                visaToDate: linkGuest ? linkGuest.visaToDate : null,
                borderGateId: linkGuest ? linkGuest.borderGateId : null,
                visaOfficeId: linkGuest ? linkGuest.visaOfficeId : null,
                visaTypeId: linkGuest ? linkGuest.visaTypeId : null,
                visaFree: linkGuest ? linkGuest.visaFree : null,
                arrivalDate: linkGuest ? linkGuest.arrivalDate : null,
                departureDate: linkGuest ? linkGuest.departureDate : null,
                birthday: guest.birthday
                  ? formatDateToString(new Date(guest.birthday))
                  : '',
              };
            });
            function secondsToTimeString(seconds: number): string {
              const hrs = Math.floor(seconds / 3600);
              const mins = Math.floor((seconds % 3600) / 60);
              const secs = seconds % 60;

              // Nếu muốn chỉ "HH:mm", bỏ phần `secs`
              return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
                2,
                '0'
              )}:${String(secs).padStart(2, '0')}`;
            }
            const reservationStatus = reservation.status;
            // console.log('Trạng thái reservation:', reservationStatus);

            // Thực hiện logic dựa trên trạng thái reservation
            if (reservationStatus === 1) {
              // console.log('Reservation đã đặt phòng nhưng chưa check-in.');
              this.isRoomSelectionDisabled = false; // Cho phép chỉnh sửa
              this.isCheckInTicked = false;
            } else if (reservationStatus === 3) {
              // console.log('Reservation đã check-in.');
              this.skipRateTypeChange = true;
              this.isRoomSelectionDisabled = true; // Vô hiệu hóa chỉnh sửa
              this.isCheckInTicked = true;
            } else {
              // console.log('Trạng thái reservation không xác định.');
              this.isRoomSelectionDisabled = false; // Mặc định cho phép chỉnh sửa
              this.isCheckInTicked = false;
            }
            this.form.get('departureDate')!.disable({ emitEvent: false });
            this.skipRateTypeChange = true;

            // Gán rackRateData trước để xử lý cost, code
            this.rackRateData = data.rackRates || [];
            this.originalRackRateData = [...this.rackRateData];
            // console.log('2', this.rackRateData);
            this.totalPaid = this.rackRateData.reduce(
              (sum, r: any) => sum + (r.paid || 0),
              0
            );
            // Gán cost & code từ rackRate (nếu có)
            const matchedRackRate = this.rackRateData.find(
              (r: any) => r.rateTypeId === reservation.rateTypeId
            );
            this.cost = matchedRackRate
              ? matchedRackRate.cost
              : reservation.nightRate || 0;
            this.code = matchedRackRate
              ? matchedRackRate.code
              : reservation.currencyCode || 'VND';
            this.form.patchValue(
              {
                resCode: reservation.resCode,
                guestId: reservation.guestId,
                noAdults: reservation.noAdults,
                noChildren: reservation.noChildren,
                roomNo: reservation.roomNo,
                roomId: reservation.roomId,
                status: reservation.status,
                guestTypeId: reservation.guestTypeId,
                groupResId: reservation.groupResId,
                rateTypeId: reservation.rateTypeId,
                discountId: reservation.discountId,
                discountAmount: reservation.discountAmount,
                marketSourceId: reservation.marketSourceId,
                bookingSourceId: reservation.bookingSourceId,
                companyId: reservation.companyId,
                discount: reservation.discount,
                depositPaid: reservation.depositPaid,
                extraBedQty: reservation.extraBedQty,
                isBreakfast: reservation.isBreakfast,
                noBreakfast: reservation.noBreakfast,
                nightRate: reservation.nightRate,
                currencyId: reservation.currencyId,
                arrivalDate: new Date(reservation.arrivalDate),
                nights: reservation.nights || 0,
                departureDate: new Date(reservation.departureDate),
                arrivalTime: secondsToTimeString(reservation.arrivalTime),
                departureTime: secondsToTimeString(reservation.departureTime),
                earlyCheckIn: reservation.earlyCheckIn,
                hiddenRate: reservation.hiddenRate,
                lateCheckOut: reservation.lateCheckOut,
                note: reservation.note,
                isConfirmed: reservation.isConfirmed,
                groupCode: reservation.groupCode,
                groupNote: reservation.groupNote,
                groupId: reservation.groupId,
              },
              { emitEvent: false }
            );

            if (this.DEBUG_RESERVATION) {
              console.groupCollapsed(
                `[Reservation] loadReservationData(${resCode}) form snapshot`
              );
              console.log('form.getRawValue():', this.form.getRawValue());
              console.log(
                'arrivalDate control:',
                this.form.get('arrivalDate')?.value
              );
              console.log(
                'departureDate control:',
                this.form.get('departureDate')?.value
              );
              console.groupEnd();
            }

            //load room data
            this.getAvailableRooms(true);
            const guestsArray = this.form.get('guests') as FormArray;
            guestsArray.clear();
            guests.forEach((guest: any) => {
              guestsArray.push(this.createGuest(guest));
            });

            const linkGuestsArray = this.form.get('linkGuests') as FormArray;
            linkGuestsArray.clear();

            linkGuests.forEach((linkGuest: any) => {
              // Tìm guest tương ứng theo guestId
              const guest = guests.find(
                (g: any) => g.guestId === linkGuest.guestId
              );
              linkGuestsArray.push(
                this.fb.group({
                  id: [linkGuest.id || null],
                  guestId: [linkGuest.guestId || null],
                  fromDate: [linkGuest.fromDate || null],
                  toDate: [linkGuest.toDate || null],
                  arrivalDate: [linkGuest.arrivalDate || null],
                  departureDate: [linkGuest.departureDate || null],
                  nights: [linkGuest.nights || null],
                  visaNo: [linkGuest.visaNo || ''],
                  borderGateId: [linkGuest.borderGateId || null],
                  visaOfficeId: [linkGuest.visaOfficeId || null],
                  xncNo: [linkGuest.xncNo || ''],
                  inVietnamToDate: [linkGuest.inVietnamToDate || null],
                  visaFromDate: [linkGuest.visaFromDate || null],
                  visaToDate: [linkGuest.visaToDate || null],
                  extraBed: [linkGuest.extraBed || 0],
                  extraPersonQty: [linkGuest.extraPersonQty || 0],
                  extraPersonPrice: [linkGuest.extraPersonPrice || 0],
                  visaTypeId: [linkGuest.visaTypeId || null],
                  purposeOfEntryId: [linkGuest.purposeOfEntryId || null],
                  visaFree: [linkGuest.visaFree || null],
                  // Lấy manager từ trường daiDien của guest tương ứng
                  manager: [guest && guest.daiDien ? 1 : 0],
                })
              );
            });

            // Patch dữ liệu cho payment form group nếu có
            if (linkPayment) {
              this.paymentForm.patchValue({
                id: linkPayment.id || null,
                paymentId: linkPayment.paymentId || null,
                amount: linkPayment.amount || 0,
                creditCardId: linkPayment.creditCardId || null,
                currencyId: linkPayment.currencyId || null,
                cardNumber: linkPayment.cardNumber || '',
                cvv: linkPayment.cvv || '',
                expireDate: linkPayment.expireDate
                  ? new Date(linkPayment.expireDate)
                  : null,
                paymentDate: linkPayment.paymentDate
                  ? new Date(linkPayment.paymentDate)
                  : null,
                note: linkPayment.note || '',
                createdDate: linkPayment.createdDate
                  ? new Date(linkPayment.createdDate)
                  : null,
                updatedDate: linkPayment.updatedDate
                  ? new Date(linkPayment.updatedDate)
                  : null,
              });
            }
            // Dữ liệu ban đầu từ DB để so sánh và phục hồi
            this.initialCreditCardId = linkPayment.creditCardId;
            this.initialCardInfo = {
              cardNumber: linkPayment.cardNumber || '',
              cvv: linkPayment.cvv || '',
              expireDate: linkPayment.expireDate
                ? new Date(linkPayment.expireDate)
                : null,
            };

            this.currentRoomInfo = {
              id: reservation.roomId,
              roomNo: reservation.roomNo,
              roomName: reservation.roomName || reservation.roomNo,
              status: 'Phòng hiện tại',
              nightRate: reservation.nightRate,
              totalDue: reservation.totalDue,
            };
            this.selectDefaultRepresentative();
            // Bật lại valueChanges
            this.form.get('departureDate')!.enable({ emitEvent: false });

            // Áp dụng khóa theo tab + backend flgView
            this.applyReservationViewMode(resCode);

            this.isUpdate = true;
            // console.log('data', data);
            this.skipRateTypeChange = false;

            const rateTypeId = this.form.get('rateTypeId')?.value;
            // console.log('giá trị current 1', rateTypeId);
            if (rateTypeId !== undefined) {
              this.onRateTypeChange(rateTypeId);
              // console.log('giá trị current 2', rateTypeId);
            }
          }
        },
        (error: any) => {
          // console.error('❌ Lỗi khi lấy dữ liệu đặt phòng:', error);
        }
      )
    );
  }

  removeLeadingSpaces(event: any, controlName: string): void {
    const inputElement = event.event.target as HTMLInputElement;
    let value = inputElement.value || '';
    let processedValue = value.trimStart();

    if (controlName === 'phone') {
      // Chỉ cho số, +, khoảng trắng, (, )
      processedValue = processedValue.replace(/[^0-9+() ]/g, '');
    }
    if (controlName === 'address') {
      const lines = processedValue.split('\n');
      processedValue = lines.map((line) => line.trimStart()).join('\n');
    }
    if (controlName === 'identifyNo') {
      // Chỉ cho chữ và số, không dấu, không khoảng trắng, không ký tự đặc biệt
      processedValue = processedValue.replace(/[^a-zA-Z0-9]/g, '');
    }
    if (controlName === 'visaNo') {
      // Chỉ cho chữ và số, không dấu, không khoảng trắng, không ký tự đặc biệt
      processedValue = processedValue.replace(/[^a-zA-Z0-9]/g, '');
    }

    inputElement.value = processedValue;
    let control = this.form.get(controlName);
    if (!control) {
      control = this.form.get('guest')?.get(controlName) ?? null;
    }

    if (control) {
      control.setValue(processedValue);
    } else {
      console.warn(`Control '${controlName}' không tồn tại.`);
    }
  }

  listenToFormChanges() {
    const linkGuestsArray = this.form.get('guests') as FormArray;

    if (!linkGuestsArray || this.selectedGuestIndex === null) return;

    // Lắng nghe thay đổi từng field trong form chính
    [
      'firstName',
      'gender',
      'identifyNo',
      'visaNo',
      'roomNo',
      'mail',
      'quocTichSelect',
    ].forEach((field) => {
      this.form.get(field)?.valueChanges.subscribe((value) => {
        this.updateGuestField(field, value);
      });
    });

    // Lắng nghe thay đổi trong guest (FormGroup)
    const guestGroup = this.form.get('guest') as FormGroup;
    if (guestGroup) {
      guestGroup.get('birthday')?.valueChanges.subscribe((value) => {
        this.updateGuestField('birthday', value);
      });

      guestGroup.get('firstname')?.valueChanges.subscribe((value) => {
        this.updateGuestField('firstname', value);
      });
      guestGroup.get('nationalityId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('nationalityId', value);
      });
      guestGroup.get('guestTypeId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('guestTypeId', value);
      });
      guestGroup.get('address')?.valueChanges.subscribe((value) => {
        this.updateGuestField('address', value);
      });
      guestGroup.get('job')?.valueChanges.subscribe((value) => {
        this.updateGuestField('job', value);
      });
      guestGroup.get('phone')?.valueChanges.subscribe((value) => {
        this.updateGuestField('phone', value);
      });
      guestGroup.get('mail')?.valueChanges.subscribe((value) => {
        this.updateGuestField('mail', value);
      });
      guestGroup.get('identifyRegionId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('identifyRegionId', value);
      });
      guestGroup.get('visaNo')?.valueChanges.subscribe((value) => {
        this.updateGuestField('visaNo', value);
      });
      guestGroup.get('visaFromDate')?.valueChanges.subscribe((value) => {
        this.updateGuestField('visaFromDate', value);
      });
      guestGroup.get('visaOfficeId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('visaOfficeId', value);
      });
      guestGroup.get('visaTypeId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('visaTypeId', value);
      });
      guestGroup.get('inVietnamToDate')?.valueChanges.subscribe((value) => {
        this.updateGuestField('inVietnamToDate', value);
      });
      guestGroup.get('borderGateId')?.valueChanges.subscribe((value) => {
        this.updateGuestField('borderGateId', value);
      });
      guestGroup.get('visaToDate')?.valueChanges.subscribe((value) => {
        this.updateGuestField('visaToDate', value);
      });
      guestGroup.get('xncNo')?.valueChanges.subscribe((value) => {
        this.updateGuestField('xncNo', value);
      });
      guestGroup.get('identifyNo')?.valueChanges.subscribe((value) => {
        this.updateGuestField('identifyNo', value);
      });
      guestGroup.get('personType')?.valueChanges.subscribe((value) => {
        this.updateGuestField('personType', value);
      });
    }
  }

  deleteGuest(guest: any): void {
    const guestsArray = this.form.get('guests') as FormArray;
    Swal.fire({
      title: 'Xác nhận xoá',
      text: `Bạn có chắc muốn xoá khách "${guest.firstName}" khỏi phòng không?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xoá',
      cancelButtonText: 'Huỷ',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    }).then((result) => {
      if (result.isConfirmed) {
        const index = guestsArray.value.findIndex(
          (g: any) => g.guestId === guest.guestId
        );

        if (index !== -1) {
          guestsArray.removeAt(index);
          // console.log('Guest deleted:', guest);

          // Cập nhật lại số lượng
          let currentNoAdults = this.form.get('noAdults')?.value || 0;
          let currentNoChildren = this.form.get('noChildren')?.value || 0;

          if (guest.personType === 'Người lớn' && currentNoAdults > 0) {
            currentNoAdults--;
          } else if (guest.personType === 'Trẻ em' && currentNoChildren > 0) {
            currentNoChildren--;
          }

          this.form.get('noAdults')?.setValue(currentNoAdults);
          this.form.get('noChildren')?.setValue(currentNoChildren);

          // ✅ Kiểm tra còn ai là đại diện không
          const guests = guestsArray.value;
          const hasDaiDien = guests.some((g: any) => g.daiDien === true);

          if (!hasDaiDien && guests.length > 0) {
            const firstGuestControl = guestsArray.at(0);
            firstGuestControl.patchValue({ daiDien: true });
            // console.log('Đặt lại đại diện cho:', firstGuestControl.value);
          }

          // console.log(
          //   'Updated noAdults:',
          //   currentNoAdults,
          //   'noChildren:',
          //   currentNoChildren
          // );

          Swal.fire({
            icon: 'success',
            title: 'Đã xoá!',
            text: 'Khách đã được xoá khỏi phòng.',
            timer: 1500,
            showConfirmButton: false,
          });
        }
      }
    });
  }

  // Hàm ánh xạ và cập nhật dữ liệu vào linkGuests
  updateGuestField(field: string, value: any) {
    const linkGuestsArray = this.form.get('guests') as FormArray;

    if (
      this.selectedGuestIndex !== null &&
      linkGuestsArray.length > this.selectedGuestIndex
    ) {
      const mappedField = this.mapField(field);
      linkGuestsArray
        .at(this.selectedGuestIndex)
        .patchValue({ [mappedField]: value }, { emitEvent: false });

      // Cập nhật DataGrid
      this.cdRef.detectChanges();
    }
  }

  // Cập nhật ánh xạ field
  mapField(field: string): string {
    const mapping: { [key: string]: string } = {
      firstName: 'firstName',
      gender: 'gender',
      identifyNo: 'identifyNo',
      visaNo: 'visaNo',
      roomNo: 'roomNo',
      job: 'job',
      phone: 'phone',
      mail: 'mail',
      note: 'note',
      quocTichSelect: 'nationality',
      address: 'address',
      birthday: 'birthday',
      nationalityId: 'nationalityId',
      visaFromDate: 'visaFromDate',
      identifyRegionId: 'identifyRegionId',
      inVietnamToDate: 'inVietnamToDate',
      borderGateId: 'borderGateId',
      visaOfficeId: 'visaOfficeId',
      visaTypeId: 'visaTypeId',
      visaToDate: 'visaToDate',
      xncNo: 'xncNo',
    };
    return mapping[field] || field;
  }

  selectDefaultRepresentative() {
    const linkGuestsArray = this.form.get('guests') as FormArray;
    if (linkGuestsArray && linkGuestsArray.length > 0) {
      // Tìm khách có `daiDien === true`
      const defaultGuestIndex = linkGuestsArray.value.findIndex(
        (guest: any) => guest.daiDien === true
      );
      // Nếu không có khách đại diện, chọn khách đầu tiên
      this.selectedGuestIndex =
        defaultGuestIndex !== -1 ? defaultGuestIndex : 0;
      // Lấy thông tin khách được chọn
      const selectedGuestIndex = this.selectedGuestIndex ?? 0; // Nếu null, gán 0
      const selectedGuest = linkGuestsArray.at(selectedGuestIndex)?.value;
      if (selectedGuest) {
        // Cập nhật thông tin vào form
        this.form.patchValue({
          firstName: selectedGuest.firstName || '',
          gender: selectedGuest.gender || '',
          guest: {
            firstName: selectedGuest.firstName || '',
            birthday: selectedGuest.birthday || '',
            nationalityId: selectedGuest.nationalityId || '',
            guestTypeId: selectedGuest.guestTypeId || '',
            address: selectedGuest.address || '',
            job: selectedGuest.job || '',
            phone: selectedGuest.phone || '',
            mail: selectedGuest.mail || '',
            visaNo: selectedGuest.visaNo || '',
            borderGateId: selectedGuest.borderGateId || '',
            visaOfficeId: selectedGuest.visaOfficeId || '',
            visaTypeId: selectedGuest.visaTypeId || '',
            identifyRegionid: selectedGuest.identifyRegionId || '',
            visaFromDate: selectedGuest.visaFromDate
              ? new Date(selectedGuest.visaFromDate)
              : null,
            visaToDate: selectedGuest.visaToDate
              ? new Date(selectedGuest.visaToDate)
              : null,
            xncNo: selectedGuest.xncNo || '',
            inVietnamtoDate: selectedGuest.inVietnamToDate || '',
            identifyNo: selectedGuest.identifyNo || '',
            personType: selectedGuest.personType || 'Người lớn',
            arrivalDate: selectedGuest.arrivalDate,
            departureDate: selectedGuest.departureDate,
          },
          dob: selectedGuest.dob ? new Date(selectedGuest.dob) : null,
        });
        this.selectedRowKeys = [selectedGuest.guestId];
        // console.log('selectedRowKeys:', this.selectedRowKeys);
      }
    }
  }
  onGuestSelectionChanged(e: any) {
    const selectedGuest = e.selectedRowsData?.[0] || null; // Lấy khách được chọn (hoặc null nếu không có)

    if (selectedGuest && selectedGuest.guestId) {
      const linkGuestsArray = this.form.get('guests')?.value ?? [];

      const foundIndex = linkGuestsArray.findIndex(
        (guest: any) => guest.guestId === selectedGuest.guestId
      );
      this.selectedGuestIndex = foundIndex !== -1 ? foundIndex : null;

      this.form.patchValue(
        {
          firstName: selectedGuest.firstName || '',
          gender: selectedGuest.gender || '',
          guest: {
            firstName: selectedGuest.firstName || '',
            birthday: selectedGuest.birthday || '',
            nationalityId: selectedGuest.nationalityId || '',
            address: selectedGuest.address || '',
            job: selectedGuest.job || '',
            phone: selectedGuest.phone || '',
            mail: selectedGuest.mail || '',
            guestTypeId: selectedGuest.guestTypeId || '',
            visaNo: selectedGuest.visaNo || '',
            borderGateId: selectedGuest.borderGateId || '',
            visaOfficeId: selectedGuest.visaOfficeId || '',
            visaTypeId: selectedGuest.visaTypeId || '',
            identifyRegionId: selectedGuest.identifyRegionId || '',
            visaFromDate:
              selectedGuest.visaFromDate &&
                !isNaN(Date.parse(selectedGuest.visaFromDate))
                ? new Date(selectedGuest.visaFromDate)
                : null,
            visaToDate:
              selectedGuest.visaToDate &&
                !isNaN(Date.parse(selectedGuest.visaToDate))
                ? new Date(selectedGuest.visaToDate)
                : null,
            xncNo: selectedGuest.xncNo || '',
            inVietnamToDate: selectedGuest.inVietnamToDate || '',
            identifyNo: selectedGuest.identifyNo || '',
            personType: selectedGuest.personType || 'Người lớn',
          },
          dob:
            selectedGuest.dob && !isNaN(Date.parse(selectedGuest.dob))
              ? new Date(selectedGuest.dob)
              : null,
        },
        { emitEvent: false }
      );

      // ✅ Đảm bảo chỉ chọn 1 dòng và cập nhật lại
      this.selectedRowKeys = [selectedGuest.guestId];
      this.selectedRowKeys = [...this.selectedRowKeys]; // Ép cập nhật
    } else {
      // Nếu không có khách nào được chọn, xóa danh sách lựa chọn
      //  this.selectedRowKeys = [];
    }

    // console.log('selectedRowKeys:', this.selectedRowKeys);
    // console.log('giá trị select:', selectedGuest);
  }
  onTimeTextBoxChanged(e: any, controlName: string): void {
    let value = e.value;

    // Nếu nhập đủ 6 số mà không có dấu :, tự động thêm vào
    if (/^\d{ 6 } $ /.test(value)) {
      value = `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4)}`;
    }

    // Nếu đúng định dạng HH:mm:ss thì kiểm tra hợp lệ
    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
      const [hh, mm, ss] = value.split(':').map(Number);
      const isValid =
        hh >= 0 && hh < 24 && mm >= 0 && mm < 60 && ss >= 0 && ss < 60;

      if (isValid) {
        // Lưu dưới dạng tổng số giây (nếu backend yêu cầu), hoặc lưu string nếu muốn
        this.form.get(controlName)?.setValue(value);
      } else {
        this.form.get(controlName)?.setValue('');
      }
    } else {
      // Nếu không đúng định dạng, xóa giá trị
      this.form.get(controlName)?.setValue('');
    }
  }

  convertTimeToSeconds(time: string): number {
    const parts = time.split(':');
    const hours = +parts[0] || 0;
    const minutes = +parts[1] || 0;
    const seconds = +parts[2] || 0;
    return hours * 3600 + minutes * 60 + seconds;
  }

  onBreakfastToggle(e: any): void {
    const checked = e.value;
    if (!checked) {
      this.form.get('noBreakfast')?.setValue(null);
    }
  }

  generateGuestId(): number {
    return Date.now();
  }

  refreshGuestList() {
    this.guests = [...(this.form.get('guests')?.value || [])];
    this.cdr.detectChanges();
  }

  updateGuestList() {
    const linkGuestsArray = this.form.get('guests') as FormArray;

    if (this.selectedGuestIndex !== null && this.selectedGuestIndex !== -1) {
      const currentGuestForm = linkGuestsArray.at(this.selectedGuestIndex);
      if (currentGuestForm) {
        currentGuestForm.patchValue(
          {
            firstName: this.form.get('firstName')?.value,
            gender: this.form.get('gender')?.value,
            idNumber: this.form.get('identifyNo')?.value,
            birthday: this.form.get('guest')?.get('birthday')?.value,
            nationalityId: this.form.get('guest')?.get('nationalityId')?.value,
            address: this.form.get('guest')?.get('address')?.value,
            job: this.form.get('guest')?.get('job')?.value,
            phone: this.form.get('guest')?.get('phone')?.value,
            mail: this.form.get('guest')?.get('mail')?.value,
            note: this.form.get('note')?.value,
            dob: this.form.get('dob')?.value,
            visaNo: this.form.get('guest')?.get('visaNo')?.value,
            borderGateId: this.form.get('guest.borderGateId')?.value,
            visaOfficeId: this.form.get('guest.visaOfficeId')?.value,
            visaTypeId: this.form.get('guest.visaTypeId')?.value,
            identifyRegionId: this.form.get('guest.identifyRegionId')?.value,
            visaFromDate: this.form.get('guest')?.get('visaFromDate')?.value,
            inVietnamToDate: this.form.get('guest.inVietnamToDate')?.value,
            visaToDate: this.form.get('guest')?.get('visaToDate')?.value,
            xncNo: this.form.get('guest')?.get('xncNo')?.value,
            identifyNo: this.form.get('guest')?.get('identifyNo')?.value,
          },
          { emitEvent: false }
        );
      }
    }

    this.refreshGuestList();
  }

  handleIdentifyNoInput(event: any): void {
    const inputElement = event.event.target as HTMLInputElement;
    let input = inputElement.value || '';
    let processedValue = input.trimStart();
    processedValue = processedValue.replace(/\D/g, '');
    if (processedValue.length !== 9 && processedValue.length !== 12) {
      if (processedValue.length > 12) {
        processedValue = processedValue.slice(0, 12);
      }
    }
    inputElement.value = processedValue;
    this.form.get('guest')?.get('identifyNo')?.setValue(processedValue);
  }
  validateEmail(event: any, controlName: string): void {
    const inputElement = event.event.target as HTMLInputElement;
    let input = inputElement.value || '';

    // Loại bỏ dấu cách đầu
    input = input.trimStart();
    inputElement.value = input; // ⚠️ cập nhật lại giá trị hiển thị

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(input)) {
      // console.warn('Email không hợp lệ:', input);
      this.form
        .get('guest')
        ?.get(controlName)
        ?.setErrors({ invalidEmail: true });
    } else {
      this.form.get('guest')?.get(controlName)?.setValue(input);
    }
  }

  // Mở modal chỉnh sửa
  openEditGuestModal(guest: any): void {
    if (!guest) {
      // console.error('Guest is undefined or null:', guest);
      return;
    }
    this.selectedGuest = guest;
    // Chuyển đổi chuỗi dd/MM/yyyy thành Date
    const parseDate = (dateStr: string | null): Date | null => {
      if (!dateStr) return null;
      const [day, month, year] = dateStr.split('/').map(Number);
      return new Date(year, month - 1, day);
    };
    // Kiểm tra nếu form đã được khởi tạo
    if (this.editGuestForm) {
      this.editGuestForm.patchValue({});
    } else {
      // console.error('editGuestForm is not initialized.');
    }

    this.isEditGuestModalOpen = true;
  }
  closeEditGuestModal(): void {
    this.isEditGuestModalOpen = false;
    this.selectedGuest = null;
  }

  async saveGuestChanges(): Promise<void> {
    if (this.editGuestForm.valid && this.selectedGuest) {
      const updatedData = this.editGuestForm.value;

      const linkGuestsArray = this.form.get('linkGuests') as FormArray;
      const linkGuestIndex = linkGuestsArray.value.findIndex(
        (link: any) => link.guestId === this.selectedGuest.guestId
      );

      if (linkGuestIndex !== -1) {
        linkGuestsArray.at(linkGuestIndex).patchValue({
          arrivalDate: updatedData.arrivalDate,
          departureDate: updatedData.departureDate,
        });
      }

      // console.log('Updated LinkGuests:', linkGuestsArray.value);

      // Tính toán giá trị nhỏ nhất của arrivalDate và lớn nhất của departureDate
      const linkGuests = linkGuestsArray.value;

      const minArrivalDate = linkGuests.reduce(
        (minDate: Date | null, linkGuest: any) => {
          const guestArrivalDate = linkGuest.arrivalDate
            ? new Date(linkGuest.arrivalDate)
            : null;
          return guestArrivalDate && (!minDate || guestArrivalDate < minDate)
            ? guestArrivalDate
            : minDate;
        },
        null
      );

      const maxDepartureDate = linkGuests.reduce(
        (maxDate: Date | null, linkGuest: any) => {
          const guestDepartureDate = linkGuest.departureDate
            ? new Date(linkGuest.departureDate)
            : null;
          return guestDepartureDate &&
            (!maxDate || guestDepartureDate > maxDate)
            ? guestDepartureDate
            : maxDate;
        },
        null
      );

      if (minArrivalDate && maxDepartureDate) {
        // Kiểm tra tính hợp lệ của ngày
        if (maxDepartureDate < minArrivalDate) {
          Swal.fire({
            icon: 'error',
            title: 'Lỗi nhập liệu!',
            text: 'Ngày đi không được nhỏ hơn ngày đến!',
            confirmButtonText: 'OK',
            confirmButtonColor: '#d33',
          });
          return;
        }

        // Nếu status === 2, kiểm tra currentRoom với previousDepartureDate và maxDepartureDate
        if (this.form.get('status')!.value === 2 && this.currentRoomInfo) {
          const previousDepartureDate = this.previousDepartureDate;
          const isCurrentRoomAvailable =
            await this.checkCurrentRoomAvailability(
              this.currentRoomInfo.id,
              previousDepartureDate!,
              maxDepartureDate
            );

          if (!isCurrentRoomAvailable) {
            Swal.fire({
              icon: 'warning',
              title: 'Phòng hiện tại không còn trống!',
              text: 'Phòng bạn đang chọn không còn trống trong khoảng thời gian mới.',
              confirmButtonText: 'OK',
              confirmButtonColor: '#d33',
            });
            return;
          }
        }

        // Cập nhật giá trị vào form
        this.form
          .get('arrivalDate')!
          .setValue(minArrivalDate, { emitEvent: false });
        this.form
          .get('departureDate')!
          .setValue(maxDepartureDate, { emitEvent: false });

        // Tính lại số đêm
        const nights = this.calculateNights(minArrivalDate, maxDepartureDate);
        this.form.get('nights')!.setValue(nights, { emitEvent: false });

        // Gọi handleFormChange để xử lý logic liên quan
        this.handleFormChange('dates'); // Truyền 'dates' để xử lý cả arrivalDate và departureDate
      }

      // Đóng modal
      this.closeEditGuestModal();
      this.cdr.markForCheck();
    }
  }
  updateGuestForm(event: any): void {
    const updatedData = event.data;
    const guestsArray = this.form.get('guests') as FormArray;
    const linkGuestsArray = this.form.get('linkGuests') as FormArray;

    const guestIndex = guestsArray.value.findIndex(
      (guest: any) => guest.guestId === updatedData.guestId
    );
    const linkGuestIndex = linkGuestsArray.value.findIndex(
      (link: any) => link.guestId === updatedData.guestId
    );

    if (guestIndex !== -1) {
      guestsArray.at(guestIndex).patchValue(updatedData);

      if (linkGuestIndex !== -1) {
        linkGuestsArray.at(linkGuestIndex).patchValue({
          arrivalDate: updatedData.arrivalDate || null,
          departureDate: updatedData.departureDate || null,
        });
      }

      if (updatedData.daiDien) {
        // Nếu khách này được chọn làm đại diện, bỏ chọn các khách khác
        guestsArray.controls.forEach((guestControl, index) => {
          if (index !== guestIndex) {
            guestControl.patchValue({ daiDien: false }, { emitEvent: false });
          }
        });
      } else {
        // Nếu khách này bỏ chọn làm đại diện, kiểm tra xem còn ai là đại diện không
        const hasRepresentative = guestsArray.controls.some(
          (ctrl) => ctrl.get('daiDien')?.value === true
        );

        // Nếu không ai là đại diện, gán khách hiện tại thành đại diện lại
        if (!hasRepresentative) {
          guestsArray
            .at(guestIndex)
            .patchValue({ daiDien: true }, { emitEvent: false });
        }
      }
    }

    // console.log('Updated Guests:', guestsArray.value); // Kiểm tra log xem dữ liệu có cập nhật không
    // console.log('Updated LinkGuests:', linkGuestsArray.value); // Kiểm tra log xem dữ liệu có cập nhật không
    this.cdr.markForCheck();
  }
  // Hàm tạo khách mới
  createGuest(initialData: any = {}): FormGroup {
    return this.fb.group({
      guestId: [initialData.id || this.generateGuestId()], // Thêm ID duy nhất
      daiDien: [initialData.daiDien || false],
      firstName: [initialData.firstName || ''],
      gender: [initialData.gender || ''],
      birthday: [initialData.birthday || ''],
      phone: [initialData.phone || ''],
      job: [initialData.job || ''],
      mail: [initialData.mail || ''],
      guestTypeId: [initialData.guestTypeId || ''],
      address: [initialData.address || ''],
      nationalityId: [initialData.nationalityId || ''],
      idNumber: [initialData.idNumber || ''],
      dob: [initialData.dob || ''],
      visaNo: [initialData.visaNo || ''],
      identifyRegionId: [initialData.identifyRegionId || ''],
      visaFromDate: [initialData.visaFromDate || ''],
      visaOfficeId: [initialData.visaOfficeId || ''],
      visaTypeId: [initialData.visaTypeId || ''],
      inVietnamToDate: [initialData.inVietnamToDate || ''],
      borderGateId: [initialData.borderGateId || ''],
      visaToDate: [initialData.visaToDate || ''],
      identifyNo: [initialData.identifyNo || ''],
      personType: [initialData.personType || 'Người lớn'],
      xncNo: [initialData.xncNo || ''],
      arrivalDate: [
        initialData.arrivalDate ? new Date(initialData.arrivalDate) : null,
      ],
      departureDate: [
        initialData.departureDate ? new Date(initialData.departureDate) : null,
      ],
    });
  }
  createLinkGuest(data?: any): FormGroup {
    return this.fb.group({
      id: [data?.id || null],
      guestId: [data?.guestId || null],
      fromDate: [data?.fromDate || null],
      toDate: [data?.toDate || null],
      arrivalDate: [data?.arrivalDate || null],
      departureDate: [data?.departureDate || null],
      nights: [data?.nights || null],
      visaNo: [data?.visaNo || ''],
      borderGateId: [data?.borderGateId || ''],
      identifyRegionId: [data?.identifyRegionId || ''],
      visaFromDate: [data?.visaFromDate || null],
      visaToDate: [data?.visaToDate || null],
      visaOfficeId: [data?.visaOfficeId || null],
      extraBed: [data?.extraBed || 0],
      xncNo: [data?.xncNo || ''],
      inVietnamToDate: [data?.inVietnamToDate || ''],
      extraPersonQty: [data?.extraPersonQty || 0],
      extraPersonPrice: [data?.extraPersonPrice || 0],
      visaTypeId: [data?.visaTypeId || null],
      purposeOfEntryId: [data?.purposeOfEntryId || null],
    });
  }

  addAdult() {
    const currentAdults = this.form.get('noAdults')!.value;
    const updatedAdults = currentAdults + 1;
    this.form.patchValue({ noAdults: updatedAdults });

    const guestsArray = this.form.get('guests') as FormArray;
    const firstGuest = guestsArray.at(0)?.value;
    // Nếu phòng chưa có khách thì khách đầu tiên là đại diện
    const isFirstGuest = guestsArray.length === 0;
    const newGuestForm = this.createGuest({
      daiDien: isFirstGuest,
      firstName: ``,
      gender: 'Nam',
      idNumber: '',
      birthday: '',
      personType: 'Người lớn',
      arrivalDate:
        firstGuest?.arrivalDate || this.form.get('arrivalDate')?.value,
      departureDate:
        firstGuest?.departureDate || this.form.get('departureDate')?.value,
    });
    guestsArray.push(newGuestForm);
    // Nếu đang isUpdate và phòng vừa rỗng, giữ lại id và resCode cũ trên form
    if (this.isUpdate && guestsArray.length === 1) {
      // Nếu formData.id đang undefined/null thì patch lại từ dữ liệu cũ
      if (
        !this.form.get('id')?.value &&
        this.currentRoomInfo &&
        this.currentRoomInfo.id
      ) {
        this.form.patchValue({
          id: this.currentRoomInfo.id,
        });
      }
      // resCode cũng phải giữ nguyên
      if (
        !this.form.get('resCode')?.value &&
        this.currentRoomInfo &&
        this.currentRoomInfo.roomNo
      ) {
        this.form.patchValue({
          resCode: this.currentRoomInfo.roomNo,
        });
      }
    }

    // Lấy guestId vừa thêm
    const newIndex = guestsArray.length - 1;
    const newGuestId = guestsArray.at(newIndex).get('guestId')?.value;

    // Cập nhật selectedGuestIndex và selectedRowKeys
    this.selectedGuestIndex = newIndex;
    this.selectedRowKeys = [newGuestId];

    // Patch lại form với thông tin khách mới (rỗng)
    const newGuest = guestsArray.at(newIndex).value;
    this.form.patchValue(
      {
        firstName: newGuest.firstName || '',
        gender: newGuest.gender || '',
        identifyNo: newGuest.idNumber || '',
        guest: {
          firstName: newGuest.firstName || '',
          birthday: newGuest.birthday || '',
          nationalityId: newGuest.nationalityId || '',
          guestTypeId: newGuest.guestTypeId || '',
          address: newGuest.address || '',
          job: newGuest.job || '',
          phone: newGuest.phone || '',
          mail: newGuest.mail || '',
          visaNo: newGuest.visaNo || '',
          borderGateId: newGuest.borderGateId || '',
          visaOfficeId: newGuest.visaOfficeId || '',
          visaTypeId: newGuest.visaTypeId || '',
          identifyRegionId: newGuest.identifyRegionId || '',
          visaFromDate: newGuest.visaFromDate
            ? new Date(newGuest.visaFromDate)
            : null,
          visaToDate: newGuest.visaToDate
            ? new Date(newGuest.visaToDate)
            : null,
        },
        dob: newGuest.dob ? new Date(newGuest.dob) : null,
      },
      { emitEvent: false }
    );
    this.cdr.markForCheck();

    // Cập nhật lại DataGrid
    this.refreshGuestList();
  }

  addChild() {
    const currentChildren = this.form.get('noChildren')!.value;
    const updatedChildren = currentChildren + 1;
    this.form.patchValue({ noChildren: updatedChildren });

    const guestsArray = this.form.get('guests') as FormArray;
    const firstGuest = guestsArray.at(0)?.value;
    // Nếu phòng chưa có khách thì khách đầu tiên là đại diện
    const isFirstGuest = guestsArray.length === 0;
    const newGuestForm = this.createGuest({
      daiDien: isFirstGuest,
      firstName: ``,
      gender: 'Nữ',
      personType: 'Trẻ em',
      arrivalDate:
        firstGuest?.arrivalDate || this.form.get('arrivalDate')?.value,
      departureDate:
        firstGuest?.departureDate || this.form.get('departureDate')?.value,
    });
    guestsArray.push(newGuestForm);
    // Nếu đang isUpdate và phòng vừa rỗng, giữ lại id và resCode cũ trên form
    if (this.isUpdate && guestsArray.length === 1) {
      if (
        !this.form.get('id')?.value &&
        this.currentRoomInfo &&
        this.currentRoomInfo.id
      ) {
        this.form.patchValue({
          id: this.currentRoomInfo.id,
        });
      }
      if (
        !this.form.get('resCode')?.value &&
        this.currentRoomInfo &&
        this.currentRoomInfo.roomNo
      ) {
        this.form.patchValue({
          resCode: this.currentRoomInfo.roomNo,
        });
      }
    }
    const newIndex = guestsArray.length - 1;
    const newGuestId = guestsArray.at(newIndex).get('guestId')?.value;
    this.selectedGuestIndex = newIndex;
    this.selectedRowKeys = [newGuestId];
    const newGuest = guestsArray.at(newIndex).value;
    this.form.patchValue(
      {
        firstName: newGuest.firstName || '',
        gender: newGuest.gender || '',
        identifyNo: newGuest.idNumber || '',
        guest: {
          firstName: newGuest.firstName || '',
          birthday: newGuest.birthday || '',
          nationalityId: newGuest.nationalityId || '',
          guestTypeId: newGuest.guestTypeId || '',
          address: newGuest.address || '',
          job: newGuest.job || '',
          phone: newGuest.phone || '',
          mail: newGuest.mail || '',
          visaNo: newGuest.visaNo || '',
          borderGateId: newGuest.borderGateId || '',
          visaOfficeId: newGuest.visaOfficeId || '',
          visaTypeId: newGuest.visaTypeId || '',
          identifyRegionId: newGuest.identifyRegionId || '',
          visaFromDate: newGuest.visaFromDate
            ? new Date(newGuest.visaFromDate)
            : null,
          visaToDate: newGuest.visaToDate
            ? new Date(newGuest.visaToDate)
            : null,
          xncNo: newGuest.xncNo || '',
          inVietnamToDate: newGuest.inVietnamToDate || '',
          identifyNo: newGuest.identifyNo || '',
          personType: newGuest.personType || 'Trẻ em',
          arrivalDate: newGuest.arrivalDate,
          departureDate: newGuest.departureDate,
        },
        dob: newGuest.dob ? new Date(newGuest.dob) : null,
      },
      { emitEvent: false }
    );

    // Cập nhật lại DataGrid
    this.refreshGuestList();
  }

  onNationalityChange(event: any) {
    if (event && event.value) {
      this.form.patchValue({
        guest: {
          nationalityId: event.value,
        },
      });
      // console.log('Nationality ID updated:', event.value);
    }
  }
  onRegionChange(event: any) {
    if (event && event.value) {
      this.form.patchValue({
        guest: {
          identifyRegionId: event.value,
        },
      });
      // console.log('Nationality ID updated:', event.value);
    }
  }

  loadMarketSources(): void {
    this.reservationsService.getMarketSource().subscribe(
      (data: TblMarketSource[]) => {
        // Sắp xếp theo pos tăng dần trước khi map
        const sortedData = data
          .slice()
          .sort((a, b) => (Number(a.pos) ?? 0) - (Number(b.pos) ?? 0));
        this.dataMarketSource = sortedData.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        if (!this.isUpdate) {
          // ✅ Gán giá trị mặc định là 1 nếu tồn tại trong danh sách
          const defaultSource = this.dataMarketSource.find((ms) => ms.id === 1);
          if (defaultSource) {
            this.form.get('marketSourceId')?.setValue(1);
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu market source:', error);
      }
    );
  }

  loadGuestType(): void {
    this.reservationsService.getGuestType().subscribe(
      (data: TblGuestType[]) => {
        // Sắp xếp theo pos tăng dần trước khi map
        const sortedData = data
          .slice()
          .sort((a, b) => (Number(a.pos) ?? 0) - (Number(b.pos) ?? 0));
        this.dataGuestType = sortedData.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        if (!this.isUpdate) {
          // ✅ Gán giá trị mặc định là 1 nếu tồn tại trong danh sách
          const defaultGuestType = this.dataGuestType.find((ms) => ms.id === 4);
          if (defaultGuestType) {
            this.form.get('guestTypeId')?.setValue(4);
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadNationality(): void {
    this.reservationsService.getNationality().subscribe(
      (data: TblNationality[]) => {
        // Map dữ liệu quốc tịch về mảng đơn giản gồm id và name
        this.dataNationality = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        if (!this.isUpdate) {
          // Tìm quốc tịch mặc định có id = 88
          const defaultNationality = this.dataNationality.find(
            (n) => n.id === 88
          );
          if (defaultNationality) {
            // Gán giá trị mặc định vào form
            this.form.get('guest')?.get('nationalityId')?.setValue(88);

            // Gọi API lấy danh sách vùng theo quốc tịch
            this.reservationsService.getRegion(88).subscribe(
              (regionData: TblRegion[]) => {
                this.dataRegion = regionData.map((region) => ({
                  id: region.id,
                  name: region.name,
                }));
              },
              (error) => {
                // console.error('Lỗi khi lấy dữ liệu vùng miền:', error);
              }
            );
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
      }
    );
  }
  /**
   * Disable check-in nếu đã check-in và ngày đến < hôm nay
   */
  get isCheckInDisabled(): boolean {
    const status = this.form?.get('status')?.value;
    const arrivalDate = this.form?.get('arrivalDate')?.value;
    if (!arrivalDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const arrival = new Date(arrivalDate);
    arrival.setHours(0, 0, 0, 0);
    // Disable nếu đã check-in (status === 3) và ngày đến < hôm nay
    return (status === 3 && arrival < today) || arrival > today;
  }
  loadBookingSource(): void {
    this.reservationsService.getBookingSource().subscribe(
      (data: TblBookingSource[]) => {
        this.dataBookingSource = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        if (!this.isUpdate) {
          // Gán giá trị mặc định là 888 nếu có trong danh sách
          const defaultBookingSource = this.dataBookingSource.find(
            (n) => n.id === 1
          );
          if (defaultBookingSource) {
            this.form.get('bookingSourceId')?.setValue(1);
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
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
        if (!this.isUpdate) {
          // Gán giá trị mặc định là 888 nếu có trong danh sách
          const defaultCompanies = this.dataCompanies.find((n) => n.id === 1);
          if (defaultCompanies) {
            this.form.get('companyId')?.setValue(1);
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
      }
    );
  }

  loadBorderGate(): void {
    this.reservationsService.getBorderGate().subscribe(
      (data: TblBorderGate[]) => {
        this.dataBorderGate = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadVisaType(): void {
    this.reservationsService.getVisaType().subscribe(
      (data: TblVisaType[]) => {
        this.dataVisaType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadVisaOffice(): void {
    this.reservationsService.getVisaOffice().subscribe(
      (data: TblVisaOffice[]) => {
        this.dataVisaOffice = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadPaymentOption(): void {
    this.reservationsService.getPayment().subscribe(
      (data: TblPaymentOptions[]) => {
        this.dataPayment = data.map((source) => {
          const payment = {
            id: source.id ? Number(source.id) : undefined,
            name: source.name,
            isDefault: source.isDefault ? Number(source.isDefault) : undefined,
          };
          // console.log('Payment option:', payment);
          return payment;
        });
        // console.log('Phương thức thanh toán:', this.dataPayment);

        // Set paymentTypeId to the id of the payment option whose id === isDefault (from backend)
        const defaultPayment = this.dataPayment.find(
          (p) => p.id === p.isDefault
        );
        if (
          defaultPayment &&
          this.paymentForm &&
          this.paymentForm.get('paymentTypeId')
        ) {
          this.paymentForm.get('paymentTypeId')!.setValue(defaultPayment.id);
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }

  loadCredit(): void {
    this.reservationsService.getCredit().subscribe(
      (data: TblCreditCard[]) => {
        this.dataCredit = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        // console.log('Danh sách thẻ tín dụng:', this.dataCredit);

        // ✅ Gán selectedCreditCard sau khi load xong danh sách thẻ
        const creditCardId = this.paymentForm.get('creditCardId')?.value;
        if (creditCardId) {
          this.selectedCreditCard = creditCardId;
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy danh sách thẻ tín dụng:', error);
      }
    );
  }

  loadRateType(): void {
    this.reservationsService.getRateType().subscribe(
      (data: TblRateType[]) => {
        this.dataRateType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));

        if (!this.isUpdate) {
          // ➕ Trường hợp thêm mới
          const defaultRateType = this.dataRateType.find((rt) => rt.id === 2);
          if (defaultRateType) {
            this.skipRateTypeChange = true;
            this.form.get('rateTypeId')?.setValue(2); // Gán mặc định
            this.skipRateTypeChange = false;

            // 👉 Gọi lại onRateTypeChange thủ công nếu muốn cập nhật nightRate ngay
            this.onRateTypeChange({ value: 2 });
          }
        } else {
          this.rateTypeId = 2;
          // console.log('📝 isUpdate = true ➝ không gán rateTypeId mặc định');
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  loadCurrency(): void {
    this.reservationsService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        // 1. Map dữ liệu để hiển thị
        this.dataCurrency = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          code: source.code ?? undefined,
        }));
        if (!this.isUpdate) {
          // 2. Tìm dòng có id === isDefault (so sánh dưới dạng string để chắc ăn)
          const defaultItem = data.find((item) => item.isDefault == '1');
          if (defaultItem) {
            this.form.get('currencyId')?.setValue(Number(defaultItem.id));
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }

  loadDiscount(): void {
    this.reservationsService.getDiscount().subscribe(
      (data: TblDiscounts[]) => {
        this.dataDiscount = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.discountCategory,
          discount: source.discount,
        }));
        if (this.isUpdate == false) {
          const defaultDiscount = this.dataDiscount.find(
            (n) => n.isDefault == 1
          );
          if (defaultDiscount) {
            this.form.get('discountId')?.setValue(defaultDiscount.id);
          }
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  onPaymentTypeChanged(e: any) {
    // console.log('Giá trị được chọn:', e.value);
    this.selectedPaymentType = e.value;

    if (this.selectedPaymentType === 9) {
      // Nếu chọn "Card" (có id = 9)
      // console.log('Gọi loadCredit()...');
      this.loadCredit();
    } else {
      // console.log('Không phải phương thức ID = 9, xóa dataCredit');
      this.dataCredit = [];
      this.selectedCreditCard = null;
    }
  }

  onDiscountChanged(event: any): void {
    const selectedDiscountId = event.value;
    const selectedDiscount = this.dataDiscount.find(
      (d) => d.id === selectedDiscountId
    );
    const discountAmountControl = this.form.get('discountAmount');

    this.isManualDiscount = selectedDiscountId === 6;

    if (this.isManualDiscount) {
      this.discount = 0;
      discountAmountControl?.setValue(0);
    } else {
      this.discount = selectedDiscount?.discount || 0;
      this.calculatePriceDiscount();
      this.updateRackRateDiscounts();
    }
  }
  updateRackRateDiscounts() {
    // console.log('Test1', this.rackRateData);

    if (!this.rackRateData || !Array.isArray(this.rackRateData)) return;
    const discountPercent = this.discount || 0;
    this.rackRateData = this.rackRateData.map((rate) => ({
      ...rate,
      discount:
        discountPercent > 0
          ? ((rate.nightRate || 0) * discountPercent) / 100
          : 0,
    }));
    // console.log('Test2', this.rackRateData);
  }
  isCheckedIn(): boolean {
    return this.form.get('status')?.value === 3;
  }
  updateRackRateDiscountsManual() {
    if (!this.rackRateData || !Array.isArray(this.rackRateData)) return;
    const totalDiscount = Math.round(
      this.form.get('discountAmount')?.value || 0
    );
    const nights = this.rackRateData.length;
    if (nights === 0) return;

    const discountPerNight = Math.floor(totalDiscount / nights / 1000) * 1000; // làm tròn xuống 1000 nếu muốn, hoặc bỏ /1000*1000 nếu không cần
    const lastNightDiscount = totalDiscount - discountPerNight * (nights - 1);

    this.rackRateData = this.rackRateData.map((rate, idx) => ({
      ...rate,
      discount: idx === nights - 1 ? lastNightDiscount : discountPerNight,
    }));
  }

  calculatePriceDiscount() {
    const nights = this.form.get('nights')?.value || 1;
    this.priceDiscount = (this.cost * nights * this.discount) / 100;
    this.form.get('discountAmount')?.setValue(this.priceDiscount);
  }
  onCreditCardSelected(event: any): void {
    const selectedCardId = event.value;
    this.selectedCreditCard = !!selectedCardId;

    if (selectedCardId === this.initialCreditCardId) {
      // Nếu chọn lại đúng loại thẻ đã lưu từ DB → patch lại dữ liệu cũ
      this.paymentForm.patchValue({
        cardNumber: this.initialCardInfo.cardNumber,
        cvv: this.initialCardInfo.cvv,
        expireDate: this.initialCardInfo.expireDate,
      });
    } else {
      // Nếu chọn loại khác → reset
      this.paymentForm.patchValue({
        cardNumber: null,
        cvv: null,
        expireDate: null,
      });
    }
  }
  // Gọi auto-fill khi blur khỏi ô số CMND/CCCD
  onIdentifyNoBlur(event: any): void {
    let value = this.form.get('guest.identifyNo')?.value;
    const eventValue = event?.event?.target?.value;
    // console.log(
    //   '[onIdentifyNoBlur] Blur event, formControl value:',
    //   value,
    //   '| event value:',
    //   eventValue
    // );
    // Nếu formControl chưa cập nhật, lấy giá trị từ event
    if ((!value || value.trim() === '') && eventValue) {
      value = eventValue;
      this.form.get('guest.identifyNo')?.setValue(value);
    }
    if (value && value.trim().length >= 6) {
      this.reservationsService
        .getByIdentifyNo(value.trim())
        .pipe(
          catchError((err) => {
            // console.error('Lỗi khi tìm khách (blur):', err);
            return of(null);
          })
        )
        .subscribe((guests: TblGuests[] | null) => {
          // console.log('[onIdentifyNoBlur] guests:', guests);
          if (guests?.length) {
            const guest = guests[0];
            // Patch các trường vào đúng vị trí (form chính hoặc guest)
            this.form.patchValue({
              firstName: guest.firstName || '',
              gender: guest.gender || '',
              note: guest.note || '',
            });
            this.form.get('guest')?.patchValue({
              lastName: guest.lastName || '',
              birthday: guest.birthday || '',
              address: guest.address || '',
              phone: guest.phone || '',
              mail: guest.mail || '',
              nationalityId: guest.nationalityId || '',
              guestTypeId: guest.guestTypeId || '',
              identifyNo: guest.identifyNo || '',
              personType: guest.personType || '',
            });
          }
        });
    }
  }
  calculateNights(startDate: Date | null, endDate: Date | null): number {
    if (!startDate || !endDate) return 0;
    const diffTime = endDate.getTime() - startDate.getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
  }

  async updateDates(changedField: string) {
    let arrivalDate = this.form.get('arrivalDate')!.value;
    let nights = this.form.get('nights')!.value;
    let departureDate = this.form.get('departureDate')!.value;
    let selectedRoomId = this.form.get('roomId')!.value;

    this.previousRoomId = this.previousRoomId ?? selectedRoomId;
    this.previousNights = this.previousNights ?? nights;
    this.previousArrivalDate = this.previousArrivalDate ?? arrivalDate;
    this.previousDepartureDate = this.previousDepartureDate ?? departureDate;

    let newArrivalDate = arrivalDate;
    let newDepartureDate = departureDate;
    let newNights = nights;

    if (changedField === 'arrivalDate' || changedField === 'nights') {
      if (nights === 0) {
        // Nếu nights = 0, departure = arrival (ở đúng 1 đêm)
        newDepartureDate = arrivalDate;
      } else {
        newDepartureDate = moment(arrivalDate).add(nights, 'days').toDate();
      }
      this.form
        .get('departureDate')!
        .setValue(newDepartureDate, { emitEvent: false });
    }

    if (changedField === 'departureDate' && departureDate) {
      if (moment(departureDate).isBefore(moment(arrivalDate), 'day')) {
        Swal.fire({
          icon: 'warning',
          title: 'Lỗi nhập liệu!',
          text: 'Ngày đi không được nhỏ hơn ngày đến!',
          confirmButtonText: 'OK',
          confirmButtonColor: '#d33',
        });

        this.restorePreviousValues();
        return;
      }

      // ✅ departure = arrival → hiểu là 1 đêm → nights = 0
      newNights = moment(departureDate).diff(moment(arrivalDate), 'days');
      this.form.get('nights')!.setValue(newNights, { emitEvent: false });
    }

    // ✅ Kiểm tra phòng trống nếu thay đổi ngày (arrivalDate, departureDate, nights)
    if (
      changedField === 'arrivalDate' ||
      changedField === 'departureDate' ||
      changedField === 'nights'
    ) {
      if (
        (this.form.get('status')!.value === 1 ||
          this.form.get('status')!.value === 2 ||
          this.form.get('status')!.value === 3) &&
        this.currentRoomInfo
      ) {
        let isCurrentRoomAvailable = true;
        const roomId = this.currentRoomInfo.id;
        const resCode = this.form.get('resCode')?.value;
        let checkArrival = arrivalDate;
        let checkDeparture = newDepartureDate;
        // Xác định khoảng kiểm tra phù hợp theo trường thay đổi
        if (changedField === 'departureDate') {
          checkArrival = arrivalDate;
          checkDeparture = departureDate;
        } else if (changedField === 'arrivalDate') {
          checkArrival = arrivalDate;
          checkDeparture = newDepartureDate;
        } else if (changedField === 'nights') {
          checkArrival = arrivalDate;
          checkDeparture = newDepartureDate;
        }
        isCurrentRoomAvailable =
          (await this.reservationsService
            .checkRoomAvailableForUpdate(
              roomId,
              checkArrival,
              checkDeparture,
              resCode
            )
            .toPromise()) ?? false; // Nếu undefined thì gán false

        if (!isCurrentRoomAvailable) {
          Swal.fire({
            icon: 'warning',
            title: 'Phòng hiện tại không còn trống!',
            text: 'Phòng bạn đang chọn không còn trống trong khoảng thời gian mới.',
            confirmButtonText: 'OK',
            confirmButtonColor: '#d33',
          });

          this.restorePreviousValues();
          return;
        }
      }
      // console.log('currentRoom', this.currentRoomInfo);
      await this.getAvailableRooms(true);

      const isRoomStillAvailable = this.rooms.some(
        (room) => room.id === Number(selectedRoomId)
      );

      if (!isRoomStillAvailable) {
        Swal.fire({
          icon: 'warning',
          title: 'Phòng không còn trống!',
          text: 'Phòng bạn đã chọn không còn trống trong khoảng thời gian mới.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#d33',
        });

        this.restorePreviousValues();
        return;
      }
    }

    // ✅ Cập nhật rackRateData
    this.updateRackRateData(newArrivalDate, newDepartureDate);

    // ✅ Nếu mọi thứ hợp lệ, cập nhật trạng thái mới
    this.previousNights = newNights;
    this.previousArrivalDate = newArrivalDate;
    this.previousDepartureDate = newDepartureDate;
  }
  onNightRateChanged(e: any): void {
    this.cost = e.value; // Cập nhật giá trị mới nếu cần

    const arrivalDate = this.form.get('arrivalDate')?.value;
    const departureDate = this.form.get('departureDate')?.value;

    if (arrivalDate && departureDate) {
      //  this.updateRackRateData(arrivalDate, departureDate);
    } else {
      console.warn(
        '❗ Chưa có arrivalDate hoặc departureDate để cập nhật rack rate.'
      );
    }
  }

  updateRackRateData(arrivalDate: Date, departureDate: Date): void {
    const momentArrival = moment(arrivalDate).startOf('day');
    const momentDeparture = moment(departureDate).startOf('day');

    const dbRackRates = this.originalRackRateData.filter(
      (item) => item.id != null
    );
    const sortedDbRates = dbRackRates
      .slice()
      .sort((a, b) => moment(a.nightDate).diff(moment(b.nightDate)));

    // Nếu ngày đến bằng ngày đi, vẫn tạo 1 bản ghi cho ngày đó
    let newDates: Date[] = [];
    if (momentArrival.isSame(momentDeparture, 'day')) {
      newDates = [momentArrival.toDate()];
    } else {
      let current = momentArrival.clone();
      while (current.isBefore(momentDeparture)) {
        newDates.push(current.toDate());
        current.add(1, 'day');
      }
    }

    const updatedRackRates: any[] = [];

    if (sortedDbRates.length && newDates.length === sortedDbRates.length) {
      // ...giữ nguyên logic cũ...
      for (let i = 0; i < newDates.length; i++) {
        const old = sortedDbRates[i];
        if (old) {
          updatedRackRates.push({
            ...old,
            id: null,
            nightDate: moment(newDates[i]).format('DD/MM/YYYY'),
            nightRate: this.cost,
            extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
          });
        }
      }
    } else if (sortedDbRates.length && newDates.length > sortedDbRates.length) {
      // ...giữ nguyên logic cũ...
      for (let i = 0; i < newDates.length; i++) {
        if (i < sortedDbRates.length) {
          updatedRackRates.push({
            ...sortedDbRates[i],
            id: null,
            nightDate: moment(newDates[i]).format('DD/MM/YYYY'),
            extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
          });
        } else {
          const lastRate = sortedDbRates[sortedDbRates.length - 1];
          updatedRackRates.push({
            ...lastRate,
            id: null,
            nightDate: moment(newDates[i]).format('DD/MM/YYYY'),
            extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
          });
        }
      }
    } else if (sortedDbRates.length && newDates.length < sortedDbRates.length) {
      // ...giữ nguyên logic cũ...
      for (let i = 0; i < newDates.length; i++) {
        updatedRackRates.push({
          ...sortedDbRates[i],
          id: null,
          nightDate: moment(newDates[i]).format('DD/MM/YYYY'),
          extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
        });
      }
    } else if (newDates.length >= 1) {
      // Trường hợp: không có dữ liệu cũ hoặc là arrival = departure
      for (let i = 0; i < newDates.length; i++) {
        updatedRackRates.push({
          id: null,
          resid: this.form.get('resCode')?.value || null,
          roomId: this.form.get('roomId')?.value || null,
          roomNo: this.form.get('roomNo')?.value || null,
          status: 1,
          nightDate: moment(newDates[i]).format('DD/MM/YYYY'),
          nightRate: this.cost,
          arrivalTime: null,
          extraPersonQty: null,
          extraPersonPrice: null,
          extrasPerson: null,
          extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
          extraBedPrice: null,
          extras: null,
          currencyId: null,
          paid: null,
          discount: null,
          blankDue: null,
          description: null,
          vat: null,
          service: null,
          tranToId: null,
          invoiceId: null,
          rateTypeId: this.form.get('rateTypeId')?.value || null,
        });
      }
    } else {
      console.warn('❗ Không hỗ trợ trường hợp không có dữ liệu từ DB.');
      return;
    }
    // console.log('📝 Cập nhật rackRateData:', updatedRackRates);
    this.rackRateData = updatedRackRates;
  }

  normalizeDate(date: string | Date): Date {
    const parsed =
      typeof date === 'string'
        ? moment(date, 'DD/MM/YYYY', true)
        : moment(date);

    return parsed.isValid() ? parsed.startOf('day').toDate() : new Date(0);
  }

  get linkGuestsArray(): FormArray {
    return this.form.get('linkGuests') as FormArray;
  }

  checkCurrentRoomAvailability(
    roomId: number,
    previousDepartureDate: Date,
    newDepartureDate: Date
  ): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.reservationsService
        .getRoomsAvailable(previousDepartureDate, newDepartureDate)
        .subscribe(
          (rooms: TblRooms[]) => {
            const isAvailable = rooms.some((room) => room.id === roomId);
            // console.log('giá trị của ngày đến', previousDepartureDate);
            // console.log('giá trị của ngày đi', newDepartureDate);
            // console.log('giá trị của phòng hiện tại', roomId);
            // console.log('Danh sách phòng trống 1:', rooms);
            // console.log('Phòng hiện tại có còn trống không:', isAvailable);
            resolve(isAvailable);
          },
          (error) => {
            // console.error('Lỗi khi kiểm tra phòng hiện tại:', error);
            reject(false);
          }
        );
    });
  }
  restorePreviousValues() {
    if (this.form.get('arrivalDate')!.value !== this.previousArrivalDate) {
      this.form
        .get('arrivalDate')!
        .setValue(this.previousArrivalDate, { emitEvent: false });
    }
    if (this.form.get('departureDate')!.value !== this.previousDepartureDate) {
      this.form
        .get('departureDate')!
        .setValue(this.previousDepartureDate, { emitEvent: false });
    }
    if (this.form.get('nights')!.value !== this.previousNights) {
      this.form
        .get('nights')!
        .setValue(this.previousNights, { emitEvent: false });
    }
    if (this.form.get('roomId')!.value !== this.previousRoomId) {
      this.form
        .get('roomId')!
        .setValue(this.previousRoomId, { emitEvent: false });
    }
  }

  onRowPrepared(e: any) {
    if (
      e.rowType === 'data' &&
      this.currentRoomInfo &&
      e.data.id === this.currentRoomInfo.id
    ) {
      e.rowElement.classList.add('highlight-current-room');
    }
  }

  getAvailableRooms(useFormData: boolean = false): Promise<void> {
    return new Promise((resolve, reject) => {
      let arrivalDate: Date | null;
      let departureDate: Date | null;

      if (useFormData) {
        arrivalDate = this.form.get('arrivalDate')!.value;
        departureDate = this.form.get('departureDate')!.value;
      } else {
        const params = this.route.snapshot.queryParams;
        arrivalDate = params['arrivalDate']
          ? new Date(params['arrivalDate'])
          : null;
        departureDate = params['departureDate']
          ? new Date(params['departureDate'])
          : null;
      }
      const previousDepartureDate = this.previousDepartureDate;
      // console.log('giá trị của previousDepartureDate:', previousDepartureDate);
      // console.log('Ngày đến:', arrivalDate);
      // console.log('Ngày đi:', departureDate);

      if (!arrivalDate || !departureDate) {
        console.warn('⚠️ Chưa chọn đủ ngày đến và ngày đi.');
        resolve();
        return;
      }
      // console.log('currentRoomInfo', this.currentRoomInfo);
      this.reservationsService
        .getRoomsAvailable(arrivalDate, departureDate)
        .subscribe(
          (data: TblRooms[]) => {
            // console.log('Danh sách phòng trống 2:', data);

            let availableRooms = data.map((room) => ({
              ...room,
              status: 'Còn trống',
            }));
            if (this.isUpdate && this.currentRoomInfo) {
              const exists = availableRooms.some(
                (r) => r.id === this.currentRoomInfo.id
              );
              if (!exists) {
                availableRooms.unshift({
                  ...this.currentRoomInfo,
                  status: 'Đang được chọn',
                });
              }
              // console.log('Phòng hiện tại:', this.currentRoomInfo);
              // console.log(
              //   'Danh sách phòng trống sau khi thêm phòng hiện tại:',
              //   availableRooms
              // );
            }
            this.rooms = availableRooms;
            resolve();
          },
          (error) => {
            console.error('Lỗi khi tải danh sách phòng trống:', error);
            reject(error);
          }
        );
    });
  }

  onRoomDropdownChanged(event: any) {
    if (event.name === 'opened') {
      this.isRoomDropdownOpened = event.value;
    }
  }

  onGridRoomSelected(event: any) {
    if (event.selectedRowsData.length > 0) {
      const selectedRoom = event.selectedRowsData[0]; // Lấy phòng được chọn
      this.selectedRoomId = selectedRoom.roomNo; // Gán giá trị vào dropdown
      // console.log('1', selectedRoom.roomNo);
      this.form.get('roomId')!.setValue(selectedRoom.roomNo); // Cập nhật vào formControlName
      this.isRoomDropdownOpened = false; // Đóng dropdown sau khi chọn
    }
  }
  handleFormChange(changedField: string) {
    const rateTypeId = this.form.get('rateTypeId')?.value;
    // console.log('🚀 handleFormChange được gọi với:', changedField);
    // console.log('💡 Giá trị hiện tại của rateTypeId:', this.rateTypeId);
    this.updateDates(changedField);
    if (
      changedField === 'arrivalDate' ||
      changedField === 'departureDate' ||
      changedField === 'nights' ||
      changedField === 'dates'
    ) {
      this.getAvailableRooms(true);
      // console.log('đang sửa');
      // 👉 Cập nhật lại rackRate nếu thay đổi ngày
      if (this.isUpdate) {
        // console.log('ta nói là đang update');
        this.updateRackRateData(
          this.form.get('arrivalDate')?.value,
          this.form.get('departureDate')?.value
        );
      } else {
        this.updateRackRateDatas();
      }
    }

    // 👉 Chỉ gọi lại khi rateTypeId hoặc roomId thay đổi
    if (
      (changedField === 'rateTypeId' || changedField === 'roomId') &&
      this.rateTypeId !== undefined
    ) {
      // console.log('✅ Gọi onRateTypeChange với giá trị:', this.rateTypeId);

      // Bỏ qua skipRateTypeChange khi roomId thay đổi
      if (changedField === 'roomId') {
        this.skipRateTypeChange = false; // Đặt skipRateTypeChange = false khi roomId thay đổi
      }

      this.onRateTypeChange({ value: this.rateTypeId });
    } else if (this.rateTypeId === undefined) {
      // console.warn('⚠️ rateTypeId vẫn bị undefined, kiểm tra lại!');
    }
    // 👉 Thêm đoạn này để cập nhật lại rackRate khi đổi phòng
    if (changedField === 'roomId') {
      if (this.isUpdate) {
        this.updateRackRateData(
          this.form.get('arrivalDate')?.value,
          this.form.get('departureDate')?.value
        );
      } else {
        this.updateRackRateDatas();
      }
    }
  }
  onTotalPaidChanged(total: number) {
    this.totalPaid = total;
  }
  get totalRoomPrice(): number {
    return (this.cost || 0) * (this.form.get('nights')?.value || 1);
  }

  get balance(): number {
    return this.totalRoomPrice - (this.totalPaid || 0);
  }

  onRateTypeChange(event: any): void {
    // console.log('🔥 Hàm onRateTypeChange đã được gọi với value:', event.value);
    this.rateTypeId = event.value;
    // console.log('giá trị skip', this.skipRateTypeChange);

    // 👉 Nếu skipFlag bật thì bỏ qua (tránh gọi khi patchValue)
    if (this.skipRateTypeChange) {
      // console.log('⛔ skipRateTypeChange đang bật, không xử lý');
      return;
    }

    const roomId = this.form.get('roomId')?.value;
    const arrivalDate = this.form.get('arrivalDate')?.value;

    // ✅ Nếu đang update và chọn lại đúng phòng ban đầu thì giữ nightRate cũ
    if (this.isUpdate && roomId === this.currentRoomInfo?.id) {
      // console.log(
      //   '🛑 isUpdate === true & phòng không đổi ➝ giữ nightRate gốc:',
      //   this.currentRoomInfo.nightRate
      // );
      this.cost = this.currentRoomInfo.nightRate;
      this.form.get('nightRate')?.setValue(this.currentRoomInfo.nightRate); // Gán lại đúng giá gốc
      return;
    }

    // ✅ Nếu là tạo mới hoặc đang update nhưng phòng đã đổi ➝ gọi API lấy giá mới
    if (
      (!this.isUpdate || roomId !== this.currentRoomInfo?.id) &&
      roomId &&
      arrivalDate &&
      this.rateTypeId
    ) {
      const formattedDate = this.formatDate(arrivalDate);

      this.reservationsService
        .getRoomDetails(roomId, formattedDate, this.rateTypeId)
        .subscribe(
          (data) => {
            // console.log('📌 Dữ liệu giá phòng nhận được:', data);
            if (data.length > 0) {
              this.cost = data[0].cost;
              this.code = data[0].code;
              this.form.get('nightRate')?.setValue(this.cost);
              // console.log(
              //   '✅ nightRate mới:',
              //   this.cost,
              //   '| Mã tiền tệ:',
              //   this.code
              // );
            } else {
              this.cost = 0;
              this.code = 'VND';
              this.form.get('nightRate')?.setValue(0);
              // console.warn(
              //   '⚠️ Không tìm thấy giá phù hợp, nightRate đặt lại = 0'
              // );
            }
            this.updateRackRateDatas();
          },
          (error) => {
            // console.error('❌ Lỗi khi lấy dữ liệu giá:', error);
          }
        );
    }
  }
  onTotalDepositAmountChange(total: number) {
    this.form.get('depositPaid')?.setValue(total);
  }
  updateRackRateDatas() {
    const arrivalDate = this.form.get('arrivalDate')?.value;
    const departureDate = this.form.get('departureDate')?.value;
    const roomId = this.form.get('roomId')?.value;
    if (this.isUpdate && roomId === this.currentRoomInfo?.id) {
      this.rackRateData = [...this.originalRackRateData];
      return;
    }

    if (arrivalDate && departureDate) {
      const startDate = new Date(arrivalDate);
      const endDate = new Date(departureDate);
      endDate.setDate(endDate.getDate() - 1);
      if (endDate < startDate) {
        this.rackRateData = [];
        return;
      }

      this.rackRateData = [];
      let currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        const dateString = this.formatDateToSlash(currentDate);

        this.rackRateData.push({
          id: null,
          nightDate: dateString,
          roomId: roomId,
          roomNo: roomId,
          nightRate: this.cost,
          extraBed: 0,
          extraPerson: 0,
          paid: 0,
          extraBedQty: this.form.get('extraBedQty')?.value ?? 0,
          remaining: 0,
          notes: '',
        });

        // Nếu ngày đến = ngày đi thì chỉ tạo 1 đêm, break luôn
        if (
          startDate.getFullYear() === endDate.getFullYear() &&
          startDate.getMonth() === endDate.getMonth() &&
          startDate.getDate() === endDate.getDate()
        ) {
          break;
        }

        currentDate.setDate(currentDate.getDate() + 1);
        // Nếu đã qua ngày đi thì dừng
        if (currentDate > endDate) break;
      }
      // console.log('✅ rackRateData sau khi cập nhật:', this.rackRateData);
    }
    // ...sau khi this.rackRateData đã được tạo xong...
    if (this.isManualDiscount) {
      this.updateRackRateDiscountsManual();
    } else {
      this.updateRackRateDiscounts();
    }
  }

  formatDateToSlash(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  onTextBoxChanged(e: any): void {
    let value = e.value;

    // Nếu nhập đủ 8 số mà không có dấu gạch chéo, tự động thêm vào
    if (/^\d{ 8 } $ /.test(value)) {
      value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4)}`;
    }

    // Nếu đúng định dạng dd/MM/yyyy thì kiểm tra hợp lệ
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
      const [dd, mm, yyyy] = value.split('/').map(Number);
      const isValid =
        mm >= 1 &&
        mm <= 12 &&
        dd >= 1 &&
        dd <= 31 &&
        yyyy > 1900 &&
        new Date(yyyy, mm - 1, dd).getMonth() === mm - 1 &&
        new Date(yyyy, mm - 1, dd).getDate() === dd;

      if (isValid) {
        this.form.get('guest.birthday')?.setValue(value);
      } else {
        this.form.get('guest.birthday')?.setValue('');
      }
    } else {
      this.form.get('guest.birthday')?.setValue('');
    }
  }

  isValidDateString(dateStr: string): boolean {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return false;

    const [dd, mm, yyyy] = dateStr.split('/').map(Number);
    const date = new Date(yyyy, mm - 1, dd);
    return (
      date.getFullYear() === yyyy &&
      date.getMonth() === mm - 1 &&
      date.getDate() === dd
    );
  }

  onDateBoxPicked(e: any) {
    const date = e.value;
    if (date && !isNaN(date.getTime())) {
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = date.getFullYear();
      const formattedDate = `${dd}/${mm}/${yyyy}`;

      this.birthdayDisplay = formattedDate;
      this.birthdayDate = date;

      // ✅ Gán vào formControl thay vì document.getElementById
      this.form.get('guest.birthday')?.setValue(formattedDate);
    }
  }

  openDialog(): void {
    this.isPopupVisible = true;
  }
  openRackRateDialog(): void {
    const arrivalDate = this.form.get('arrivalDate')?.value;
    const departureDate = this.form.get('departureDate')?.value;
    const roomId = this.form.get('roomId')?.value;
    const cost = this.cost;
    const code = this.code;
    const noAdults = this.form.get('noAdults')?.value;
    // console.log('this.cost:', cost); // Kiểm tra giá trị của cost

    const updatedData =
      this.rackRateData.length > 0 ? this.rackRateData : this.cost;
    // console.log('Updated Data:', updatedData); // Kiểm tra giá trị của updatedData
    if (!arrivalDate || !departureDate || !roomId) {
      // console.error('Thiếu dữ liệu để mở chi tiết giá phòng!');
      return;
    }

    // console.log('Dữ liệu truyền đi:', {
    //   arrivalDate,
    //   departureDate,
    //   roomId,
    //   cost,
    //   code,
    //   noAdults,
    //   updatedData,
    // });
    // Gọi dialog với dữ liệu
    //  this.showRackRateDialog = true;
    this.popupVisible = true;
  }
  get customerName(): string {
    const guestsArray = this.form.get('guests') as FormArray;
    if (!guestsArray || guestsArray.length === 0) return '';
    const guest = guestsArray.value.find((g: any) => g.daiDien === true);
    return guest ? guest.firstName || '' : '';
  }

  // Hàm mở modal
  openFindCustomerModal(): void {
    const roomId = this.form.get('roomId')?.value;
    const cost = this.cost;
    const code = this.code;
    this.isFindCustomerModalOpen = true; // Mở modal
  }
  // Hàm đóng modal
  closeFindCustomerModal(): void {
    this.isFindCustomerModalOpen = false; // Đóng modal
  }
  openDepositModal() {
    this.showDepositDialog = true; // Hiển thị modal
  }

  closeDepositModal() {
    this.showDepositDialog = false; // Ẩn modal khi nhận sự kiện close
  }

  closeRackRateDialog() {
    this.popupVisible = false;
  }
  refreshGrid() {
    if (this.grid) {
      this.grid.instance.refresh();
    }
  }
  // ...existing code...

  // Hàm cập nhật trạng thái check-in và disable phòng
  updateCheckInTicked() {
    const arrivalDate = this.form.get('arrivalDate')?.value;
    this.isTodayArrival = this.checkIfToday(arrivalDate);
    const status = this.form.get('status')?.value;
    if (status === 3 && this.isTodayArrival) {
      this.isCheckInTicked = true;
      this.isRoomSelectionDisabled = true;
    } else if (!this.isTodayArrival) {
      if (this.isCheckInTicked) {
        this.isCheckInTicked = false;
      }
      if (status === 3) {
        if (this.totalDepositPaid > 0) {
          this.form.get('status')?.setValue(2);
        } else {
          this.form.get('status')?.setValue(1);
        }
      }
      this.isRoomSelectionDisabled = true;
    } else {
      this.isCheckInTicked = status === 3;
      this.isRoomSelectionDisabled = false;
    }
  }
  syncLinkGuestsFromGuests() {
    const guests = this.form.get('guests')?.value || [];
    const oldLinkGuests = this.form.get('linkGuests')?.value || [];
    const linkGuestsFormArray = this.fb.array<FormGroup>([]);
    guests.forEach((guest: any) => {
      const existing = oldLinkGuests.find(
        (lg: any) => lg.guestId === guest.guestId
      );
      // console.log('oldLinkGuests:', oldLinkGuests);
      // console.log('guest:', guest);
      // console.log('existing:', existing);
      const linkGuestGroup = this.fb.group({
        id: [existing?.id || guest?.id || Date.now()],
        guestId: [guest?.guestId || guest?.id || null],
        resId: [this.form.value.resCode],
        fromDate: [this.form.value.fromDate],
        toDate: [this.form.value.toDate],
        arrivalDate: [this.form.value.arrivalDate],
        departureDate: [this.form.value.departureDate],
        nights: [this.form.value.nights],
        visaNo: [guest?.visaNo || existing?.visaNo || ''],
        borderGateId: [guest?.borderGateId || existing?.borderGateId || ''],
        xncNo: [guest?.xncNo || existing?.xncNo || ''],
        identifyRegionId: [
          guest?.identifyRegionId || existing?.identifyRegionId || '',
        ],
        visaFromDate: [guest?.visaFromDate || existing?.visaFromDate || null],
        visaOfficeId: [guest?.visaOfficeId || existing?.visaOfficeId || null],
        visaToDate: [guest?.visaToDate || existing?.visaToDate || null],
        extraBed: [guest?.extraBed || existing?.extraBed || 0],
        inVietnamToDate: [
          guest?.inVietnamToDate || existing?.inVietnamToDate || null,
        ],
        extraPersonQty: [
          guest?.extraPersonQty || existing?.extraPersonQty || 0,
        ],
        extraPersonPrice: [
          guest?.extraPersonPrice || existing?.extraPersonPrice || 0,
        ],
        visaTypeId: [guest?.visaTypeId || existing?.visaTypeId || null],
        purposeOfEntryId: [
          guest?.purposeOfEntryId || existing?.purposeOfEntryId || null,
        ],
        manager: [guest?.daiDien ? 1 : 0],
      });

      linkGuestsFormArray.push(linkGuestGroup);
    });

    this.form.setControl('linkGuests', linkGuestsFormArray);
  }
  onCheckInTick(e: any) {
    this.isCheckInTicked = e.value;
    const status = this.form.get('status')?.value;
    const arrivalDate = this.form.get('arrivalDate')?.value;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!e.value) {
      if (arrivalDate) {
        const aDate = new Date(arrivalDate);
        aDate.setHours(0, 0, 0, 0);
        if (
          aDate.getTime() === today.getTime() &&
          (this.totalPaid == null || this.totalPaid <= 0)
        ) {
          this.form.get('arrivalDate')?.enable();
        } else {
          this.form.get('arrivalDate')?.disable();
          // Không auto bật lại check-in: cho phép bỏ tick theo yêu cầu nghiệp vụ
          // (status sẽ được set khi bấm Cập nhật).
        }
      }
    } else {
      // Nếu status là 3 và arrivalDate là hôm nay, khi tick lại thì phải disable arrivalDate
      if (status === 3 && arrivalDate) {
        const aDate = new Date(arrivalDate);
        aDate.setHours(0, 0, 0, 0);
        if (aDate.getTime() === today.getTime()) {
          this.form.get('arrivalDate')?.disable();
        }
      }
    }
    // Không set status ở đây!
  }
  // Thêm các phương thức xử lý nút
  onCapNhat(redirect: boolean = false): void {
    if (this.flgView === 1) {
      Swal.fire({
        icon: 'warning',
        title: 'Chế độ chỉ xem',
        text: 'Tab này đang bị khóa để tránh sửa đồng thời. Vui lòng quay lại tab mở đầu tiên để cập nhật.',
        confirmButtonText: 'OK',
      });
      return;
    }
    if (!this.form.valid) {
      this.form.markAllAsTouched();
      Swal.fire({
        icon: 'error',
        title: 'Dữ liệu không hợp lệ',
        text: 'Vui lòng kiểm tra lại thông tin trước khi cập nhật.',
        confirmButtonText: 'Đã hiểu',
      });
      return;
    }
    // Kiểm tra nếu không còn khách nào trong phòng thì báo lỗi
    const guestsArray = this.form.get('guests') as FormArray;
    if (guestsArray && guestsArray.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Không có khách!',
        text: 'Phòng phải có ít nhất 1 khách. Vui lòng thêm khách trước khi cập nhật.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#d33',
      });
      return;
    }
    if (this.isCheckInTicked) {
      this.form.get('status')?.setValue(3);
    } else {
      // Nếu bỏ check-in, kiểm tra có đặt cọc không
      if (this.totalDepositPaid > 0) {
        this.form.get('status')?.setValue(2);
      } else {
        this.form.get('status')?.setValue(1);
      }
    }
    function formatBirthday(birthday: string | Date): string | null {
      if (!birthday) return null;
      if (birthday instanceof Date) {
        const dd = String(birthday.getDate()).padStart(2, '0');
        const mm = String(birthday.getMonth() + 1).padStart(2, '0');
        const yyyy = birthday.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
      }
      // Nếu là string dạng dd/MM/yyyy thì giữ nguyên, nếu là dạng khác thì cố gắng chuyển đổi
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(birthday)) return birthday;
      if (/^\d{8}$/.test(birthday)) {
        // Chuyển "01022003" thành "01/02/2003"
        return `${birthday.slice(0, 2)}/${birthday.slice(
          2,
          4
        )}/${birthday.slice(4)}`;
      }
      return birthday; // fallback
    }
    function timeStringToSeconds(timeStr: string): number {
      if (!timeStr) return 0;
      const parts = timeStr.split(':').map(Number);
      const hours = parts[0] || 0;
      const minutes = parts[1] || 0;
      const seconds = parts[2] || 0;
      return hours * 3600 + minutes * 60 + seconds;
    }

    this.syncLinkGuestsFromGuests();
    // IMPORTANT: use getRawValue() so disabled controls (e.g. arrivalDate when check-in) are included
    const formData = this.form.getRawValue();
    const formatDateToCustomFormat = (
      dateInput: string | Date | null | undefined
    ): string | undefined => {
      if (dateInput == null || dateInput === '') return undefined;
      const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (isNaN(date.getTime())) return undefined;
      date.setHours(0, 0, 0);
      const day = String(date.getDate()).padStart(2, '0');
      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      const month = monthNames[date.getMonth()];
      const year = String(date.getFullYear()).slice(-2);
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    };

    const daiDienGuest = (formData.guests || []).find(
      (guest: any) => guest.daiDien === true
    );
    let guestId = daiDienGuest
      ? daiDienGuest.guestId || daiDienGuest.id
      : undefined;
    // console.log('giá trị của guestId', guestId);
    const formattedArrivalDate =
      formatDateToCustomFormat(formData.arrivalDate) ||
      formatDateToCustomFormat(this.form.get('arrivalDate')?.value);
    const formattedDepartureDate =
      formatDateToCustomFormat(formData.departureDate) ||
      formatDateToCustomFormat(this.form.get('departureDate')?.value);

    const reservationRequest = {
      id: formData.id || undefined,
      resCode: formData.resCode,
      guestId: guestId,
      guestTypeId: formData.guestTypeId,
      groupId: formData.groupId,
      groupResId: formData.groupResId,
      roomId: formData.roomId,
      roomNo: formData.roomId,
      status: formData.status,
      fromDate: formData.fromDate,
      toDate: formData.toDate,
      arrivalDate: formattedArrivalDate,
      departureDate: formattedDepartureDate,
      arrivalTime: timeStringToSeconds(formData.arrivalTime),
      departureTime: timeStringToSeconds(formData.departureTime),
      nights: formData.nights,
      noAdults: this.form.get('noAdults')?.value,
      noChildren: this.form.get('noChildren')?.value,
      extraBedQty: formData.extraBedQty,
      extraBedPrice: formData.extraBedPrice,
      extras: formData.extras,
      extraPersonQty: formData.extraPersonQty,
      extraPersonPrice: formData.extraPersonPrice,
      extrasPerson: formData.extrasPerson,
      rateTypeId: formData.rateTypeId,
      nightRate: formData.nightRate,
      totalRate: formData.nightRate * formData.nights,
      currencyId: formData.currencyId,
      discountId: formData.discountId,
      discount: formData.discount,
      discountAmount: formData.discountAmount,
      depositPaid: formData.depositPaid,
      tax: formData.tax,
      note: formData.note,
      companyId: formData.companyId,
      marketSourceId: formData.marketSourceId,
      bookingSourceId: formData.bookingSourceId,
      confirmNum: formData.confirmNum,
      hiddenRate: formData.hiddenRate,
      earlyCheckIn: formData.earlyCheckIn,
      lateCheckOut: formData.lateCheckOut,
      isBreakfast: formData.isBreakfast,
      noBreakfast: formData.noBreakfast,
      vehicleRegisId: formData.vehicleRegisId,
      referralId: formData.referralId,
      bookerId: formData.bookerId,
      commission: formData.commission,
      vat: formData.vat,
      service: formData.service,
      createdDate: formData.createdDate,
      updatedDate: formData.updatedDate,
      cancelNote: formData.cancelNote,
      deleteNote: formData.deleteNote,
      checkInDate: formData.checkInDate,
      checkOutDate: formData.checkOutDate,
      isConfirmed: formData.isConfirmed,
      credit: this.totalPaid || 0,
    };
    const linkPaymentRequest = {
      id: this.paymentForm.get('id')?.value || undefined,
      resId: this.form.get('resCode')?.value,
      creditCardId: this.paymentForm.get('creditCardId')?.value,
      cardNumber: this.paymentForm.get('cardNumber')?.value,
      paymentId: this.paymentForm.get('paymentId')?.value,
      amount: this.paymentForm.get('amount')?.value,
      cvv: this.paymentForm.get('cvv')?.value,
      expireDate: this.paymentForm.get('expireDate')?.value,
      currencyId: this.paymentForm.get('currencyId')?.value,
      paymentDate: this.paymentForm.get('paymentDate')?.value,
      note: this.paymentForm.get('note')?.value,
      createdDate: this.paymentForm.get('createdDate')?.value,
      updatedDate: this.paymentForm.get('updatedDate')?.value,
    };

    const guestRequest = (formData.guests || []).map((guest: any) => ({
      id: guest?.guestId || undefined,
      titleId: guest?.titleId || undefined,
      firstName: guest?.firstName || '',
      lastName: guest?.lastName || '',
      vietnamName: guest?.vietnamName || '',
      vietnam: guest?.vietnam || '',
      gender: guest?.gender || undefined,
      companyId: guest?.companyId || undefined,
      postal: guest?.postal || '',
      identifyNo: guest?.identifyNo || '',
      identifyDate: guest?.identifyDate || '',
      identifyRegionId: guest?.identifyRegionId || undefined,
      address: guest?.address || '',
      address1: guest?.address1 || '',
      address2: guest?.address2 || '',
      address3: guest?.address3 || '',
      address4: guest?.address4 || '',
      nationalityId: guest?.nationalityId || undefined,
      countryId: guest?.countryId || undefined,
      regionId: guest?.regionId || undefined,
      birthday: formatBirthday(guest?.birthday) || null,
      exactBirthday: guest?.exactBirthday || '',
      visaNo: guest?.visaNo || '',
      job: guest?.job || '',
      state: guest?.state || '',
      postcode: guest?.postcode || '',
      phone: guest?.phone || '',
      mobile: guest?.mobile || '',
      fax: guest?.fax || '',
      mail: guest?.mail || '',
      website: guest?.website || '',
      guestTypeId: guest?.guestTypeId || undefined,
      languageId: guest?.languageId || undefined,
      personType: guest?.personType || '',
      note: guest?.note || '',
      identifyTypeId: guest?.identifyTypeId || undefined,
      ethnicId: guest?.ethnicId || undefined,
      religionId: guest?.religionId || undefined,
      visaOfficeId: guest?.visaOfficeId || null,
      visaTypeId: guest?.visaTypeId || null,
      residenceCard: guest?.residenceCard || '',
      profilePic: guest?.profilePic || null,
      identifyPic: guest?.identifyPic || null,
      createdId: guest?.createdId || undefined,
      createdDate: guest?.createdDate || '',
      createdTime: guest?.createdTime || undefined,
      updatedId: guest?.updatedId || undefined,
      updatedDate: guest?.updatedDate || '',
      updatedTime: guest?.updatedTime || undefined,
      active: guest?.active || '',
      isContact: guest?.isContact || '',
      isHistory: guest?.isHistory || '',
    }));
    // console.log('guestRequest:', guestRequest);

    const guestDaiDien = this.form
      .get('guests')
      ?.value.find((guest: any) => guest.daiDien === true);
    const linkGuestRequest = (formData.linkGuests || []).map((link: any) => ({
      ...link,
      manager: typeof link.manager === 'undefined' ? 0 : link.manager,
    }));
    // console.log('linkGuestRequest:', linkGuestRequest);
    // console.log('isUpdate:', this.isUpdate);
    // Chuyển đổi rackRateData sang rackRateRequest
    const rackRateRequest = (this.rackRateData || []).map((rate: any) => ({
      id: rate.id || undefined,
      resid: rate.resid || formData.resCode,
      roomId: rate.roomId || formData.roomId,
      roomNo: rate.roomNo || formData.roomId,
      status: rate.status || 1,
      nightDate: rate.nightDate || formData.arrivalDate,
      arrivalTime: rate.arrivalTime || 14,
      nightRate: rate.nightRate || formData.cost || 0,
      extraPersonQty: rate.extraPersonQty || 0,
      extraPersonPrice: rate.extraPersonPrice || 0,
      extrasPerson: rate.extrasPerson || 0,
      extraBedQty: rate.extraBedQty || 0,
      extraBedPrice: rate.extraBedPrice || 0,
      extras: rate.extras || 0,
      currencyId: rate.currencyId || formData.currencyId || 1,
      paid: rate.paid || 0,
      discount: rate.discount || 0,
      blankDue: rate.blankDue || 0,
      description: rate.description || '',
      vat: rate.vat || 0,
      service: rate.service || 0,
      tranToId: rate.tranToId || null,
      invoiceId: rate.invoiceId || null,
      rateTypeId: rate.rateTypeId || formData.rateTypeId,
    }));

    // Tạo payload cho API
    const addReservationRequest = {
      reservationRequest,
      linkPaymentRequest,
      guestRequest,
      linkGuestRequest,
      rackRateRequest,
    };
    //  console.log ('arrivalDate được gửi:', reservationRequest.arrivalDate);
    //   console.log('firstName', guestRequest.firstName);
    //   console.log('reservationRequest:', reservationRequest);
    // Gọi API tạo hoặc cập nhật reservation

    this.reservationsService
      .createOrUpdateReservation(addReservationRequest, this.isUpdate)
      .subscribe(
        (response: any) => {
          Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: 'Thông tin đặt phòng đã được lưu.',
            timer: 2000,
            showConfirmButton: false,
          }).then(() => {
            // Nếu không phải "Lưu và thoát", reload lại dữ liệu từ DB
            if (!redirect) {
              const resCode = this.form.get('resCode')?.value;
              if (resCode) {
                this.isUpdate = true;
                this.skipRateTypeChange = true; // Bật skipRateTypeChange để tránh gọi lại onRateTypeChange
                // Lưu lại các giá trị trước khi load lại
                const arrivalDate = this.form.get('arrivalDate')?.value;
                const departureDate = this.form.get('departureDate')?.value;
                const nights = this.form.get('nights')?.value;
                const roomId = this.form.get('roomId')?.value;
                const rateTypeId = this.form.get('rateTypeId')?.value;
                this.loadReservationData(resCode).subscribe(() => {
                  // Sau khi load xong dữ liệu thì patch lại các giá trị nếu cần
                  this.form.patchValue({
                    //          arrivalDate,
                    //          departureDate,
                    //          nights,
                    //  roomId,
                    //  rateTypeId
                  });

                  const guestsArray = this.form.get('guests') as FormArray;
                  if (guestsArray && guestsArray.length > 0) {
                    guestsArray.at(0).patchValue({
                      arrivalDate,
                      departureDate,
                    });
                  }

                  if (arrivalDate && departureDate) {
                    this.getAvailableRooms(false);
                  }

                  this.isTodayArrival = this.checkIfToday(arrivalDate);

                  this.previousArrivalDate = arrivalDate;
                  this.previousDepartureDate = departureDate;
                  this.previousNights = nights;
                  this.previousRoomId = roomId;
                });
              }
            } else {
              this.router.back();
            }
          });
          if (!this.isUpdate) {
            this.isUpdate = true;
          }
          // Chỉ chuyển hướng nếu là "Lưu và thoát"
          // if (redirect) {
          //   this.router.go('/');
          // }
        },
        (error: any) => {
          // console.error('Lỗi khi lưu thông tin:', error);

          let message = 'Đã xảy ra lỗi không xác định.';

          // Ưu tiên lỗi từ backend
          if (error?.error?.message) {
            message = error.error.message;
          } else if (typeof error.error === 'string') {
            message = error.error;
          } else if (error.message) {
            message = error.message;
          }

          // Sửa lại điều kiện này:
          if (message.includes('Mã đặt phòng đã tồn tại')) {
            this.reservationsService.getMaxResCode().subscribe(
              (maxResCode: number) => {
                const newResCode = maxResCode + 1;
                Swal.fire({
                  icon: 'warning',
                  title: 'Mã đặt phòng bị trùng!',
                  text: `Hệ thống đã tự động chuyển sang mã mới: ${newResCode}`,
                }).then((result) => {
                  if (result.isConfirmed) {
                    this.form.get('resCode')?.setValue(newResCode);
                  }
                });
              },
              (maxError) => {
                Swal.fire({
                  icon: 'error',
                  title: 'Lỗi!',
                  text: 'Không thể lấy mã ResCode mới. Vui lòng thử lại.',
                });
              }
            );
          } else {
            Swal.fire({
              icon: 'error',
              title: 'Lỗi!',
              text: message,
            });
          }
        }
      );
  }
  onRackRateUpdated(updatedData: any[]) {
    // console.log('📌 Dữ liệu rack rate nhận từ con:', updatedData);
    this.rackRateData = updatedData;
    this.cdr.markForCheck();
  }

  onCostUpdated(newCost: number) {
    // console.log('📌 Giá mới cập nhật từ con:', newCost);
    this.cost = newCost;
    this.cdr.markForCheck();
  }

  goToDashboard() {
    this.router.back();
  }
  reloadDepositPayments(newData: any[]) {
    this.depositPayments = newData;
    this.cdr.markForCheck();
  }

  private getReservationLockKey(resCode: number): string {
    return `${this.RES_LOCK_PREFIX}${resCode}`;
  }

  private getReservationOverrideKey(resCode: number): string {
    return `${this.RES_OVERRIDE_PREFIX}${resCode}`;
  }

  private hasReservationEditOverride(resCode: number): boolean {
    // sessionStorage là theo-tab, dùng để đảm bảo tab mở đầu tiên (được phép sửa)
    // vẫn giữ quyền sau khi reload, kể cả khi backend trả flgView=1.
    return sessionStorage.getItem(this.getReservationOverrideKey(resCode)) === '1';
  }

  private setReservationEditOverride(resCode: number, enabled: boolean) {
    const key = this.getReservationOverrideKey(resCode);
    if (enabled) sessionStorage.setItem(key, '1');
    else sessionStorage.removeItem(key);
  }

  private readReservationLock(
    resCode: number
  ): { owner: string; ts: number } | null {
    try {
      const raw = localStorage.getItem(this.getReservationLockKey(resCode));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        owner: String((parsed as any).owner ?? ''),
        ts: Number((parsed as any).ts ?? 0),
      };
    } catch {
      return null;
    }
  }

  private writeReservationLock(resCode: number) {
    const payload = { owner: this.tabInstanceId, ts: Date.now() };
    localStorage.setItem(
      this.getReservationLockKey(resCode),
      JSON.stringify(payload)
    );
  }

  private isReservationLockExpired(lock: { owner: string; ts: number }): boolean {
    if (!lock?.ts) return true;
    return Date.now() - lock.ts > this.RES_LOCK_TTL_MS;
  }

  private tryAcquireReservationLock(resCode: number): boolean {
    const existing = this.readReservationLock(resCode);
    if (
      !existing ||
      this.isReservationLockExpired(existing) ||
      existing.owner === this.tabInstanceId
    ) {
      this.writeReservationLock(resCode);
      this.lockResCode = resCode;
      return true;
    }
    return false;
  }

  private refreshReservationLock() {
    if (this.lockResCode == null) return;
    const existing = this.readReservationLock(this.lockResCode);
    if (existing?.owner === this.tabInstanceId) {
      this.writeReservationLock(this.lockResCode);
      return;
    }

    // Mất lock -> chuyển sang chỉ xem
    this.stopReservationLockHeartbeat();
    this.setViewMode(true);
  }

  private startReservationLockHeartbeat(resCode: number) {
    this.stopReservationLockHeartbeat();
    this.lockHeartbeatHandle = setInterval(() => {
      this.refreshReservationLock();
    }, this.RES_LOCK_HEARTBEAT_MS);
    this.lockResCode = resCode;
  }

  private stopReservationLockHeartbeat() {
    if (this.lockHeartbeatHandle) {
      clearInterval(this.lockHeartbeatHandle);
    }
    this.lockHeartbeatHandle = null;
  }

  private releaseReservationLock() {
    if (this.lockResCode == null) return;
    const resCode = this.lockResCode;
    const existing = this.readReservationLock(resCode);
    if (existing?.owner === this.tabInstanceId) {
      localStorage.removeItem(this.getReservationLockKey(resCode));

      // Best-effort unlock on backend (for cross-browser/session edit lock)
      try {
        this.reservationsService.unlockReservation(resCode).subscribe({
          next: () => { },
          error: () => { },
        });
      } catch { }
    }
    this.setReservationEditOverride(resCode, false);
    this.lockResCode = null;
    this.stopReservationLockHeartbeat();
  }

  private setViewMode(viewOnly: boolean) {
    this.flgView = viewOnly ? 1 : 0;

    if (viewOnly) {
      if (!this.disabledByViewMode) {
        this.form.disable({ emitEvent: false });
        this.disabledByViewMode = true;
      }
      return;
    }
    this.cdr.markForCheck();

    if (this.disabledByViewMode) {
      this.form.enable({ emitEvent: false });
      this.disabledByViewMode = false;

      // Khôi phục các disable/enable đặc thù sau khi bật lại form
      try {
        this.form.get('departureDate')?.enable({ emitEvent: false });
      } catch { }
    }
  }

  private applyReservationViewMode(resCode: number) {
    this.lastLoadedResCode = resCode;

    // Backend flgView=1: khóa trên toàn hệ thống (khác browser vẫn thấy).
    // Nhưng cho phép tab đang được sửa (đã có override) vẫn được thao tác sau reload.
    if (this.backendFlgView === 1 && !this.hasReservationEditOverride(resCode)) {
      this.setViewMode(true);
      this.stopReservationLockHeartbeat();
      return;
    }

    // Nếu đang giữ lock cho reservation khác thì nhả
    if (this.lockResCode != null && this.lockResCode !== resCode) {
      this.releaseReservationLock();
    }

    const acquired = this.tryAcquireReservationLock(resCode);
    if (acquired) {
      this.setReservationEditOverride(resCode, true);
      this.setViewMode(false);
      this.startReservationLockHeartbeat(resCode);
    } else {
      this.setViewMode(true);
      this.stopReservationLockHeartbeat();
    }
  }

  private onStorageEvent = (event: StorageEvent) => {
    if (!event.key) return;
    if (this.lastLoadedResCode == null) return;
    const currentKey = this.getReservationLockKey(this.lastLoadedResCode);
    if (event.key !== currentKey) return;

    if (
      this.backendFlgView === 1 &&
      !this.hasReservationEditOverride(this.lastLoadedResCode)
    ) {
      this.setViewMode(true);
      return;
    }

    // Có thay đổi lock từ tab khác -> thử lấy lại nếu đang bị khóa
    if (this.flgView === 1) {
      const acquired = this.tryAcquireReservationLock(this.lastLoadedResCode);
      if (acquired) {
        this.setReservationEditOverride(this.lastLoadedResCode, true);
        this.setViewMode(false);
        this.startReservationLockHeartbeat(this.lastLoadedResCode);
      }
    }
  };
}
