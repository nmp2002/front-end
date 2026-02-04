import { Component, OnInit, ViewChild, ViewEncapsulation, ChangeDetectionStrategy, ChangeDetectorRef, HostListener, OnDestroy } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup } from '@angular/forms';

import { ReservationsService } from '../../../_services/reservations.service';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblBorderGate } from '../../../model/TblBorderGate';
import { ActivatedRoute } from '@angular/router';
import { TblNationality } from '../../../model/TblNationality';
import { DxDataGridComponent } from 'devextreme-angular';
import { TblRooms } from '../../../model/tblRooms';
import { TblPaymentOptions } from '../../../model/TblPaymentOptions';
import { TblCreditCard } from '../../../model/TblCreditCard';
import { TblRateType } from '../../../model/TblRateType';
import { TblDiscounts } from '../../../model/tblDiscounts';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
import { TblBookingSource } from 'src/app/model/TblBookingSource';
import { TblCompanies } from 'src/app/model/TblCompanies';
import Swal from 'sweetalert2';
import { TblGuestType } from 'src/app/model/TblGuestType';
import { firstValueFrom, Observable, Subscription } from 'rxjs';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblDepositPayment } from 'src/app/model/TblDepositPayment';
import { RoomsService } from 'src/app/_services/rooms.service';
import { RouterService } from 'src/app/_services/router.service';
import { WebSocketService } from 'src/app/_services/websocket.service';

@Component({
  selector: 'app-group-reservation',
  templateUrl: './groupReservation.component.html',
  styleUrls: ['./groupReservation.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupReservationComponent implements OnInit, OnDestroy {
  flgView: number = 0;
  private readonly tabInstanceId: string;
  private wsSubscription: Subscription | undefined;
  form: FormGroup;
  rooms: TblRooms[] = [];
  currentResCode: string = ''; // Store resCode
  @ViewChild('grid', { static: false }) grid!: DxDataGridComponent;
  guests: any[] = [];
  changePrice = true;
  isOpenChangePrice = false;
  selectedRoom: number | null = null;
  selectedRoomId: number | null = null;
  isRoomDropdownOpened = false;
  isReadOnly = true;
  isUpdate = false;
  isGroupFormVisible = false;
  isFindGroupVisible = false;
  groupGuestList: any[] = [];
  groupGuestListUpdate: any[] = [];
  selectedPaymentType: any;
  selectedCreditCard: any;
  previousValues: any = {};
  cost: number = 0;
  code: string = '';
  isOpenSelectRoom = false;
  rateTypeId!: number;
  discount: number = 0;
  priceDiscount: number = 0;
  dataMarketSource: { id: number | undefined; name: string | undefined }[] = [];
  dataGuestType: { id: number | undefined; name: string | undefined }[] = [];
  dataBorderGate: { id: number | undefined; name: string | undefined }[] = [];
  dataNationality: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataRateType: { id: number | undefined; name: string | undefined }[] = [];
  dataBookingSource: { id: number | undefined; name: string | undefined }[] =
    [];
  roomTypes: any[] = [];
  allRooms: TblRooms[] = [];
  roomPriceData: any;
  roomCost: any[] = [];
  dataRoomArea: any[] = [];
  dataCompanies: { id: number | undefined; name: string | undefined }[] = [];
  dataDiscount: {
    id: number | undefined;
    name: string | undefined;
    discount: number | undefined;
    isDefault: number | undefined;
  }[] = [];
  dataCurrency: any[] = [];
  dataSource: any[] = [];
  roomData: any[] = [];
  isAll = false;
  isTodayArrival = false;
  minDate: Date = new Date();
  openLinkGuest = false;
  showDepositDialog = false;
  depositPayments: TblDepositPayment[] = [];
  totalDepositPaid: number = 0;
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private reservationsService: ReservationsService,
    private groupResService: GroupReservationsService,
    private roomsService: RoomsService,
    private router: RouterService,
    private cdr: ChangeDetectorRef,
    private webSocketService: WebSocketService
  ) {
    const existingTabId = sessionStorage.getItem('groupReservationTabInstanceId');
    this.tabInstanceId =
      existingTabId || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    if (!existingTabId) {
      sessionStorage.setItem('groupReservationTabInstanceId', this.tabInstanceId);
    }

    this.form = this.fb.group({
      groupResRequest: this.fb.group({
        id: [null],
        resCode: [null],
        groupCode: [null],
        groupId: [null],
        discountAmount: [null],
        linkPayment: this.fb.group({
          id: [null],
          datePayment: [null],
          timePayment: [null],
          linkId: [null],
          paymentId: [null],
          cashierId: [null],
          guestId: [null],
          companyId: [null],
          creditCardId: [null],
          deptorId: [null],
          cardNumber: [null],
          expireDate: [null],
          cvv: [null],
          amount: [null],
          exchangeRate: [null],
          currencyId: [null],
          note: [null],
          groupPayment: [null],
        }),
        group: this.fb.group({
          id: [null],
          groupCode: [''],
          groupName: [''],
          personTypeId: [null],
          languageId: [null],
          contactFirstName: [''],
          contactLastName: [''],
          contactPhone: [''],
          contactEmail: [''],
          contactId: [''],
          postal: [''],
          address: [''],
          nationalityId: [88],
          countryId: [null],
          regionId: [null],
          state: [''],
          postCode: [''],
          phone: [''],
          fax: [''],
          email: [''],
          companyId: [null],
        }),
        personTypeId: [4],
        guestTypeId: [4],
        arrivalDate: [null],
        departureDate: [null],
        arrivalTime: [''],
        departureTime: [''],
        nights: [null],
        status: [1],
        rooms: [0],
        adults: [0],
        children: [0],
        extraBedQty: [null],
        extraBedPrice: [null],
        extraPersonQty: [null],
        extraPersonPrice: [null],
        rateTypeId: [2],
        nightRate: [0],
        totalRate: [0],
        currencyId: [null],
        discountId: [null],
        discount: [null],
        subTotal: [null],
        tax: [null],
        taxTotal: [null],
        depositPaid: [0],
        totalDue: [null],
        isWait: [false],
        isDeleted: [false],
        isCancel: [false],
        isConfirmed: [false],
        tranferRoom: [false],
        tranferService: [false],
        vehicleRegisId: [null],
        referralId: [null],
        bookerId: [null],
        commission: [null],
        credit: [0],
        balancedue: [0],
        note: [null],
        vat: [false],
        service: [false],
        bookingManagerId: [null],
        bookingId: [null],
        marketSourceId: [1],
        bookingSourceId: [1],
        isEdit: [false],
        hiddenRate: [false],
        showName: [false],
        lateCheckout: [false],
        earlyCheckin: [false],
        isBreakfast: [true],
        confirmNum: [null],
      }),
      roomData: this.fb.array([]),
      reservationsRequest: this.fb.array([]),
      oldLinkGuest: this.fb.array([]),
      deleteLinkGuest: this.fb.array([]),
    });
  }
  ngOnInit(): void {
    this.loadMarketSources();
    this.loadGuestType();
    this.loadBorderGate();
    this.loadNationality();
    this.loadPaymentOption();
    this.loadRateType();
    this.loadDiscount();
    this.loadBookingSource();
    this.loadCompanies();
    this.loadRoomCost();
    this.loadRoomTypes();
    this.loadCurrency();
    this.loadRoomData();
  }
  get someGroupResControl() {
    return this.form.get('groupResRequest') as FormControl;
  }
  get isGroupStatusLocked(): boolean {
    const status = this.form.get('groupResRequest.status')?.value;
    return status == 3 || status == 4;
  }
  calculateConNo = (rowData: any): number => {
    const a = rowData.totalRate; // ví dụ: tổng tiền
    const b = rowData.credit; // ví dụ: đã thanh toán

    if (b != null) {
      return a - b; // nếu b null thì coi là 0
    } else {
      return a;
    }
  };

  // Helper: chuyển số (0/1) từ backend -> boolean cho UI
  private numToBool(v: any): boolean {
    if (v === true || v === false) return v;
    if (v === 1 || v === '1') return true;
    if (v === 0 || v === '0') return false;
    return !!v;
  }

  // Helper: chuyển boolean -> số (0/1) cho backend
  private boolToNum(v: any): number {
    return v ? 1 : 0;
  }

  ngAfterViewInit(): void {
    this.khoiTao();
    this.listenToFormChanges();
  }

  khoiTao = async (resCodeOverride?: any, id: any = null) => {
    let params: any;
    // debugger;
    // Ưu tiên lock/resCode truyền vào trực tiếp (từ onSubmit)
    if (resCodeOverride) {
      params = { resCode: resCodeOverride, id: id };
    } else {
      // Check encoded payload params
      const paramMap = this.route.snapshot.queryParamMap;
      const payload = paramMap.get('payload');
      if (payload) {
        try {
          const json = this.base64UrlDecodeToString(payload);
          const decoded = JSON.parse(json);
          if (decoded) {
            params = {};
            if (decoded.resCode) {
              params.resCode = decoded.resCode;
              this.currentResCode = String(decoded.resCode);
            }
            if (decoded.id) {
              params.id = decoded.id;
            }
            if (decoded.arrival) params.arrivalDate = decoded.arrival;
            if (decoded.departure) params.departureDate = decoded.departure;
          }
        } catch { }
      }
    }

    if (!params) {
      if (resCodeOverride) {
        params = { resCode: resCodeOverride };
      } else {
        params = await firstValueFrom(this.route.queryParams);
      }
    }

    this.changePrice = true;
    if (params['id']) {
      // Decode if it's base64 string (simple check if not number)
      let id = params['id'];
      if (typeof id === 'string' && isNaN(Number(id))) {
        id = this.decodeResCode(id);
      }

      // Call findById (No DB Lock)
      const res = await firstValueFrom(
        this.groupResService.findById(id)
      );
      if (res === null) {
        this.router.go('/');
        return;
      }
      this.currentResCode = String(res.groupResRequest.resCode);

      // WebSocket Locking Logic
      this.webSocketService.connect();
      if (!this.wsSubscription) {
        this.wsSubscription = this.webSocketService.messages$.subscribe(msg => {
          if (msg.action === 'LOCK') {
            if (msg.status === 'SUCCESS') {
              console.log('WS: Lock acquired');
              this.isReadOnly = false;
              this.form.enable({ emitEvent: false });
              this.cdr.markForCheck(); // Trigger UI update
            } else {
              console.warn('WS: Lock failed', msg);
              this.isReadOnly = true;
              // Show alert
              const lockedBy = msg.lockedBy ? ` (Session: ${msg.lockedBy})` : '';
              Swal.fire('Locked', `Bản ghi đang được sửa bởi người khác${lockedBy}`, 'warning');
              this.form.disable({ emitEvent: false });
              this.cdr.markForCheck(); // Trigger UI update
            }
          }
        });
      }

      // Request Lock
      this.webSocketService.sendMessage({
        action: 'LOCK',
        id: Number(id),
        resType: 2 // Group Reservation
      });


      this.isUpdate = true;
      this.flgView = res.groupResRequest.flgView || 0;
      // if (this.flgView == 1) {
      //   this.isReadOnly = true;
      // }

      let a = res.groupResRequest.resCode;
      res.groupResRequest.resCode = a.toString().padStart(5, '0');
      res.groupResRequest.arrivalTime = this.secondsToTimeString(
        res.groupResRequest.arrivalTime
      );
      res.groupResRequest.departureTime = this.secondsToTimeString(
        res.groupResRequest.departureTime
      );
      this.roomTypes = res.roomTypes;
      this.form.patchValue(res, { emitEvent: false });
      // Đồng bộ kiểu dữ liệu: backend trả 0/1 -> UI checkbox cần boolean
      try {
        const tr = (res.groupResRequest as any)?.tranferRoom;
        const ts = (res.groupResRequest as any)?.tranferService;
        this.form
          .get('groupResRequest.tranferRoom')
          ?.setValue(this.numToBool(tr), { emitEvent: false });
        this.form
          .get('groupResRequest.tranferService')
          ?.setValue(this.numToBool(ts), { emitEvent: false });
      } catch { }
      this.form.patchValue(
        {
          groupResRequest: {
            discountAmount: Number(res.groupResRequest.discountAmount),
          },
        },
        { emitEvent: false }
      );
      // console.log('discountAmount:', res.groupResRequest.discountAmount);

      this.groupGuestList = res.reservationsRequest;
      this.dataSource = [...this.groupGuestList];
      this.groupGuestListUpdate = [];
      this.previousValues = {
        arrivalDate: res.groupResRequest.arrivalDate,
        departureDate: res.groupResRequest.departureDate,
        nights: this.form.get('groupResRequest.nights')?.value,
      };
      this.isTodayArrival = this.checkIfToday(
        this.form.get('groupResRequest.arrivalDate')?.value
      );
      this.cost = this.form.get('groupResRequest.totalRate')?.value;

      // Sync discount percent
      this.discount = res.groupResRequest.discount || 0;

      this.updatePeoPleAndCost();
    } else if (params['arrivalDate'] && params['departureDate']) {
      let res = await firstValueFrom(this.groupResService.getMaxResCode());
      res += 1;

      let padded = res.toString().padStart(5, '0');
      this.currentResCode = padded;

      this.form.patchValue(
        {
          groupResRequest: {
            resCode: padded,
            arrivalDate: params['arrivalDate'],
            departureDate: params['departureDate'],
            nights: this.calculateNights(
              new Date(params['arrivalDate']),
              new Date(params['departureDate'])
            ),
          },
        },
        {
          emitEvent: false,
        }
      );
      this.loadSystemConfig();
      this.changePrice = true;
      this.previousValues = {
        arrivalDate: new Date(params['arrivalDate']),
        departureDate: new Date(params['departureDate']),
        nights: this.form.get('groupResRequest.nights')?.value,
      };

      this.isTodayArrival = this.checkIfToday(
        this.form.get('groupResRequest.arrivalDate')?.value
      );
    } else {
      this.router.go('/');
    }
    this.cdr.markForCheck();
  };
  loadDepositPayments = async (resCode: number) => {
    this.groupResService.getDeposit(resCode).subscribe((data) => {
      this.depositPayments = data;
      this.totalDepositPaid = this.depositPayments.reduce(
        (sum, p) => sum + (p.amount || 0),
        0
      );
      this.cdr.markForCheck();
    });
  };
  reloadDepositPayments(newData: any[]) {
    this.depositPayments = newData;
  }
  loadRoomData() {
    this.roomsService.getRooms().subscribe((data) => {
      this.allRooms = data;
      this.cdr.markForCheck();
    });
  }
  loadRoomTypes() {
    this.reservationsService.getRoomType().subscribe((data) => {
      this.dataRoomArea = data.map((source) => ({
        id: source.id ? Number(source.id) : undefined,
        name: source.code,
      }));
      this.cdr.markForCheck();
    });
  }
  onCheckInChange(e: any) {
    const isChecked = e.value;
    if (this.form.get('groupResRequest.status')?.value == 4) {
      return;
    }
    const newStatus = isChecked ? 3 : 1; // Default bỏ tích là quay về 1
    this.form.get('groupResRequest.status')?.setValue(newStatus);
  }
  loadRoomCostTwo(data: any[]) {
    this.roomCost = data;
  }
  loadCompanies(): void {
    this.reservationsService.getCompanies().subscribe(
      (data: TblCompanies[]) => {
        this.dataCompanies = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));

        // Gán giá trị mặc định là 888 nếu có trong danh sách
        const defaultCompanies = this.dataCompanies.find((n) => n.id === 1);
        if (defaultCompanies) {
          this.form.get('groupResRequest.companyId')?.setValue(1);
        }
        this.cdr.markForCheck();
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
      }
    );
  }

  listenToFormChanges() {
    this.form
      .get('groupResRequest.departureDate')
      ?.valueChanges.subscribe((value) => {
        this.handleFormChange('departureDate');
      });
    this.form
      .get('groupResRequest.arrivalDate')
      ?.valueChanges.subscribe((value) => {
        this.handleFormChange('arrivalDate');
      });
    this.form.get('groupResRequest.nights')?.valueChanges.subscribe((value) => {
      this.handleFormChange('nights');
    });
  }
  private revertingAll = false; // chặn lặp

  changeIsAll(e: any) {
    if (this.revertingAll) return; // nếu đang revert thì bỏ
    const next = e.value as boolean;
    const prev = e.previousValue as boolean;
    if (this.isUpdate) {
      this.revertingAll = true;
      this.isAll = prev; // sync model
      e.component.option('value', prev); // sync UI
      setTimeout(() => {
        this.revertingAll = false;
        Swal.fire({
          title: 'Cảnh báo',
          text: 'Vui lòng dùng chức năng Sửa giá phòng!',
          icon: 'warning',
          confirmButtonText: 'OK',
        });
      }, 0);
      return;
    }
    this.isAll = next;
  }

  availableDate(): Observable<boolean> {
    if (this.isUpdate) {
      const roomNew = [
        ...new Set(this.groupGuestListUpdate.map((guest) => guest.roomId)),
      ];
      const roomOld = [
        ...new Set(this.groupGuestList.map((guest) => guest.roomId)),
      ];
      // Use currentResCode if form value is missing
      const resCodeVal = this.currentResCode || this.form.get('groupResRequest.resCode')?.value;
      const resCodeStr = resCodeVal ? String(resCodeVal) : '';

      return this.groupResService.availableDate(
        new Date(this.form.get('groupResRequest.arrivalDate')?.value),
        new Date(this.form.get('groupResRequest.departureDate')?.value),
        resCodeStr,
        roomNew,
        roomOld
      );
    } else {
      const roomNew = [
        ...new Set(this.dataSource.map((guest) => guest.roomId)),
      ];
      // Use currentResCode even for new reservations
      const resCodeVal = this.currentResCode || this.form.get('groupResRequest.resCode')?.value;
      const resCodeStr = resCodeVal ? String(resCodeVal) : '';

      return this.groupResService.availableDate(
        new Date(this.form.get('groupResRequest.arrivalDate')?.value),
        new Date(this.form.get('groupResRequest.departureDate')?.value),
        resCodeStr,
        roomNew,
        []
      );
    }
  }

  isPatching = false;

  handleFormChange(field: string) {
    if (this.isPatching) return;

    const arrivalDate = new Date(
      this.form.get('groupResRequest.arrivalDate')?.value
    );
    this.changePrice = false;
    if (field === 'arrivalDate') {
      const nights = Number(
        this.form.get('groupResRequest.nights')?.value || 0
      );
      if (this.previousValues.arrivalDate) {
        const newDepartureDate = new Date(arrivalDate);
        newDepartureDate.setDate(newDepartureDate.getDate() + nights);
        this.form
          .get('groupResRequest.departureDate')
          ?.setValue(newDepartureDate, { emitEvent: false });

        this.availableDate().subscribe(
          (res) => {
            if (res) {
              this.previousValues.arrivalDate = arrivalDate;
              this.previousValues.departureDate = newDepartureDate;
              this.updateNight();
              this.previousValues.nights = this.form.get(
                'groupResRequest.nights'
              )?.value;
              this.isTodayArrival = this.checkIfToday(
                this.form.get('groupResRequest.arrivalDate')?.value
              );
              this.updateDataSource();
            } else {
              this.isPatching = true; // ✅ ngăn loop
              this.changePrice = true;
              this.form.patchValue({
                groupResRequest: {
                  arrivalDate: this.previousValues.arrivalDate,
                  departureDate: this.previousValues.departureDate,
                  nights: this.previousValues.nights,
                },
              });
              setTimeout(() => {
                this.isPatching = false; // ✅ cho phép xử lý lại sau 1 "tick"
              }, 0);
            }
          },
          (error) => {
            // Lấy message lỗi an toàn
            const msg = error?.error?.message || error?.message || 'Không thể cập nhật ngày!';
            Swal.fire({
              icon: 'warning',
              title: 'Không thể thay đổi ngày',
              text: msg,
              confirmButtonText: 'OK',
            });

            // Revert logic
            this.isPatching = true;
            this.changePrice = true;
            this.form.patchValue({
              groupResRequest: {
                arrivalDate: this.previousValues.arrivalDate,
                departureDate: this.previousValues.departureDate,
                nights: this.previousValues.nights,
              },
            });
            setTimeout(() => {
              this.isPatching = false;
            }, 0);
          }
        );
      }
    } else if (field == 'departureDate') {
      const departureDate = new Date(
        this.form.get('groupResRequest.departureDate')?.value
      );
      const newNights = this.calculateNights(arrivalDate, departureDate);
      this.form.get('groupResRequest.nights')?.setValue(newNights, {
        emitEvent: false,
      });
      this.availableDate().subscribe(
        (res) => {
          if (res) {
            this.previousValues.departureDate = departureDate;
            this.previousValues.nights = newNights;
            this.updateDataSource();
          } else {
            this.isPatching = true;
            this.changePrice = true;
            this.form.patchValue({
              groupResRequest: {
                arrivalDate: this.previousValues.arrivalDate,
                departureDate: this.previousValues.departureDate,
                nights: this.previousValues.nights,
              },
            });
            setTimeout(() => {
              this.isPatching = false; // ✅ cho phép xử lý lại sau 1 "tick"
            }, 0);
          }
        },
        (error) => {
          const msg = error?.error?.message || error?.message || 'Không thể cập nhật ngày!';
          Swal.fire({
            icon: 'warning',
            title: 'Không thể thay đổi ngày',
            text: msg,
            confirmButtonText: 'OK',
          });

          this.isPatching = true;
          this.changePrice = true;
          this.form.patchValue({
            groupResRequest: {
              arrivalDate: this.previousValues.arrivalDate,
              departureDate: this.previousValues.departureDate,
              nights: this.previousValues.nights,
            },
          });
          setTimeout(() => {
            this.isPatching = false; // ✅ cho phép xử lý lại sau 1 "tick"
          }, 0);
        }
      );
    } else if (field === 'nights') {
      this.onNightsChange();
    }
  }
  openDepositDialog() {
    if (!this.isUpdate) {
      Swal.fire({
        title: 'Thông báo',
        text: 'Bạn cần tạo đặt phòng trước khi tạo đặt cọc.',
        icon: 'warning',
        confirmButtonText: 'OK',
      });
      return;
    } else if (this.changePrice) {
      this.loadDepositPayments(this.form.get('groupResRequest.resCode')?.value);
      this.showDepositDialog = true;
    } else {
      Swal.fire({
        title: 'Thông báo',
        text: 'Bạn cần cập nhật dữ liệu trước khi tạo đặt cọc.',
        icon: 'warning',
        confirmButtonText: 'OK',
      });
    }
  }
  openChangeRoomPrice() {
    const id = this.form.get('groupResRequest.currencyId')?.value;
    const code = this.dataCurrency.find((c) => c.id === id)?.code;

    this.roomPriceData = {
      resCode: this.form.get('groupResRequest.resCode')?.value,
      id: this.form.get('groupResRequest.id')?.value,
      groupName: this.form.get('groupResRequest.group.groupName')?.value,
      arrivalDate: this.form.get('groupResRequest.arrivalDate')?.value,
      departureDate: this.form.get('groupResRequest.departureDate')?.value,
      nights: this.form.get('groupResRequest.nights')?.value,
      currency: code,
      currencyId: this.form.get('groupResRequest.currencyId')?.value,
      rooms: this.form.get('groupResRequest.rooms')?.value,
    };
    if (!this.isUpdate) {
      Swal.fire({
        title: 'Thông báo',
        text: 'Bạn cần tạo đặt phòng trước khi thay đổi giá phòng.',
        icon: 'warning',
        confirmButtonText: 'OK',
      });
      return;
    } else if (this.changePrice) {
      this.isOpenChangePrice = true;
    } else {
      Swal.fire({
        title: 'Thông báo',
        text: 'Bạn cần cập nhật dữ liệu trước khi thay đổi giá phòng.',
        icon: 'warning',
        confirmButtonText: 'OK',
      });
    }
  }
  closeFindGroupModal() {
    this.isFindGroupVisible = false;
  }
  loadCurrency(): void {
    this.reservationsService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        // 1. Map dữ liệu để hiển thị
        this.dataCurrency = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          code: source.code ?? undefined,
        }));

        // 2. Tìm dòng có id === isDefault (so sánh dưới dạng string để chắc ăn)
        if (this.form.get('groupResRequest.currencyId')?.value == null) {
          const defaultItem = data.find((item) => item.isDefault == '1');
          if (defaultItem) {
            this.form
              .get('groupResRequest.currencyId')
              ?.setValue(Number(defaultItem.id));
          }
        }
        this.cdr.markForCheck();
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }
  formatDateToSlash(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }
  updateDataSource() {
    const arrivalDate = this.form.get('groupResRequest.arrivalDate')?.value;
    const departureDate = this.form.get('groupResRequest.departureDate')?.value;
    const nights = this.form.get('groupResRequest.nights')?.value;
    this.groupGuestList = this.groupGuestList.map((row) => {
      return {
        ...row,
        arrivalDate: arrivalDate,
        departureDate: departureDate,
        nights: nights,
        totalRate: nights * row.nightRate,
      };
    });
    this.groupGuestListUpdate = this.groupGuestListUpdate.map((row) => {
      return {
        ...row,
        arrivalDate: arrivalDate,
        departureDate: departureDate,
        nights: nights,
        totalRate: nights * row.nightRate,
      };
    });
    this.dataSource = [...this.groupGuestList, ...this.groupGuestListUpdate];
    this.updatePeoPleAndCost();
    this.cdr.markForCheck();
  }

  updateDataField(fieldName: string, value: any): void {
    this.form.get(fieldName)?.setValue(value);
  }
  onGroupSelected(event: any) {
    if (event && event.id) {
      this.form.patchValue({
        groupResRequest: {
          groupId: event.id,
          groupCode: event.groupCode,
          group: { ...event },
        },
      });
    } else {
      this.form.patchValue({
        groupResRequest: {
          groupId: null,
          groupCode: null,
        },
      });
      this.form.get('groupResRequest.group')?.reset();
    }
  }
  handleRowUpdated(e: any) {
    const updatedRow = e.data;
    const roomCode = updatedRow.roomCode;
    const sameRoomRows = this.dataSource.filter(
      (row) => row.roomCode == roomCode
    );
    //console.log("same room:", sameRoomRows);

    if (updatedRow.manager) {
      sameRoomRows.forEach((row) => {
        if (row != updatedRow) row.manager = 0;
      });
    } else {
      if (sameRoomRows.length == 1) {
        updatedRow.manager = 1;
      } else {
        const newRep = sameRoomRows.find(
          (row) => row != updatedRow && row.manager
        );
        if (!newRep) {
          const fallbackRow = sameRoomRows.find((row) => row != updatedRow);
          if (fallbackRow) fallbackRow.manager = 1;
        }
      }
    }

    this.dataSource = [...this.dataSource];
    this.groupGuestList = this.dataSource;
    this.cdr.markForCheck();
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

  loadMarketSources(): void {
    this.reservationsService.getMarketSource().subscribe(
      (data: TblMarketSource[]) => {
        this.dataMarketSource = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        this.cdr.markForCheck();
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu market source:', error);
      }
    );
  }

  loadGuestType(): void {
    this.reservationsService.getGuestType().subscribe(
      (data: TblGuestType[]) => {
        this.dataGuestType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        this.cdr.markForCheck();
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }

  loadNationality(): void {
    this.reservationsService.getNationality().subscribe(
      (data: TblNationality[]) => {
        this.dataNationality = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        this.cdr.markForCheck();
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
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
        this.cdr.markForCheck();
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }

  loadPaymentOption(): void {
    this.reservationsService.getPayment().subscribe(
      (data: TblPaymentOptions[]) => {
        this.dataPayment = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        if (!this.isUpdate) {
          this.form
            .get('groupResRequest.linkPayment.paymentId')
            ?.setValue(data[0].isDefault);
        }
        this.cdr.markForCheck();
        // console.log('Phương thức thanh toán:', this.dataPayment);
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  handleTrigger() {
    if (!this.isAll) return;

    const value = this.form.get('groupResRequest.nightRate')?.value;
    this.saveNumberBox({ value }); // Giả lập $event như DevExtreme
  }

  saveNumberBox(e: any) {
    if (this.isAll) {
      var nightRate = e.value;
      if (this.isUpdate) {
        this.groupGuestListUpdate.forEach((row) => {
          row.nightRate = nightRate;
          row.totalRate = nightRate * row.nights;
          row.balancedue = nightRate;
          row.credit = 0;
        });
      }

      this.groupGuestList.forEach((row) => {
        row.nightRate = nightRate;
        row.totalRate = nightRate * row.nights;
        row.balancedue = nightRate;
        row.credit = 0;
      });
      var rooms = this.form.get('groupResRequest.rooms')?.value;
      nightRate = nightRate * rooms;
      this.isAll = false;
      this.form.get('groupResRequest.nightRate')?.setValue(nightRate);
      this.dataSource = [...this.groupGuestList, ...this.groupGuestListUpdate];
      this.updatePeoPleAndCost();
    }
  }

  loadRoomCost() {
    this.groupResService.getAllRoomCost().subscribe(
      (data: any[]) => {
        this.roomCost = data;
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu chi phí phòng:', error);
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
        const creditCardId = this.form.get(
          'groupResRequest.linkPayment.creditCardId'
        )?.value;
        if (creditCardId) {
          this.selectedCreditCard = creditCardId;
        }
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách thẻ tín dụng:', error);
      }
    );
  }
  loadSystemConfig() {
    this.groupResService.systemConfig().subscribe((data: any) => {
      this.form.get('groupResRequest')?.patchValue(
        {
          arrivalTime: data.CheckInTime,
          departureTime: data.CheckOutTime,
        },
        { emitEvent: false }
      );
    });
  }
  loadRateType(): void {
    this.reservationsService.getRateType().subscribe(
      (data: TblRateType[]) => {
        this.dataRateType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }

  loadBookingSource(): void {
    this.reservationsService.getBookingSource().subscribe(
      (data: TblBookingSource[]) => {
        this.dataBookingSource = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));

        const defaultBookingSource = this.dataBookingSource.find(
          (n) => n.id === 1
        );
        if (defaultBookingSource) {
          this.form.get('bookingSourceId')?.setValue(1);
        }
      },
      (error) => {
        // console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
      }
    );
  }

  editLinkGuest(linkGuest: any): void {
    if (this.isUpdate && this.groupGuestListUpdate.length == 0) {
      if (!this.changePrice) {
        this.notifyUpdate();
      } else {
        // const groupReq = this.form.get('groupResRequest')?.value;
        const payload: any = {
          id: linkGuest.resId
        };
        const token = this.encodeHintsToBase64Url(payload);
        this.router.navigate('/dashboard/reservation/' + token);
      }
    } else {
      // Check if guest exists in the list being updated/viewed
      const listToCheck = this.isUpdate
        ? this.groupGuestListUpdate
        : this.dataSource;

      if (listToCheck.find((guest) => guest.roomCode === linkGuest.roomCode)) {
        // Re-open group member form
        this.openLinkGuest = true;
      } else {
        this.notifyUpdate();
      }
    }
  }
  closeDepositModal() {
    this.showDepositDialog = false;
    this.khoiTao();
  }

  deleteLinkGuest(linkGuest: any): void {
    // console.log('linkguest:', linkGuest);

    Swal.fire({
      title: 'Xác nhận xoá',
      text: `Bạn có chắc muốn xoá khách "${linkGuest.firstName}" khỏi phòng ${linkGuest.roomCode} không?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xoá',
      cancelButtonText: 'Huỷ',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    }).then((result) => {
      if (result.isConfirmed) {
        // Nếu là cập nhật, xoá trong groupGuestListUpdate

        if (this.isUpdate) {
          this.groupGuestListUpdate = this.groupGuestListUpdate.filter(
            (guest) => guest.id !== linkGuest.id
          );
        }
        this.groupGuestList = this.groupGuestList.filter(
          (guest) => guest.id !== linkGuest.id
        );

        this.dataSource = [
          ...this.groupGuestList,
          ...this.groupGuestListUpdate,
        ];

        this.changePrice = false;
        this.updatePeoPleAndCost();
        if (linkGuest.resId) {
          this.form.get('deleteLinkGuest')?.value.push(linkGuest);
        } else {
          //kiểm tra nếu không còn khách nào trong phòng vừa xóa thì cũng xóa khỏi mảng selectroom
          if (
            !this.dataSource.find(
              (guest) => guest.roomCode === linkGuest.roomCode
            )
          ) {
            this.roomData.forEach((group) => {
              group.childRooms.forEach((room: any) => {
                if (room.roomCode === linkGuest.roomCode) {
                  room.selected = false;
                  group.selected -= 1;
                }
              });
            });
          }
        }
      }
    });
  }
  loadDiscount(): void {
    this.reservationsService.getDiscount().subscribe(
      (data: TblDiscounts[]) => {
        this.dataDiscount = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.discountCategory,
          discount: source.discount,
          isDefault: source.isDefault,
        }));

        if (this.isUpdate == false) {
          const defaultDiscount = this.dataDiscount.find(
            (n) => n.isDefault == 1
          );
          if (defaultDiscount) {
            this.form
              .get('groupResRequest.discountId')
              ?.setValue(defaultDiscount.id);
          }
        } else {
          this.calculatePriceDiscount();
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

  onDiscountChanged(event: any) {
    const selectedDiscount = this.dataDiscount.find(
      (d) => d.id === event.value
    );
    if (selectedDiscount) {
      this.discount = selectedDiscount.discount || 0;
      this.isReadOnly = selectedDiscount.name != 'Customer';

      this.calculatePriceDiscount();
    }
  }

  calculatePriceDiscount() {
    this.priceDiscount = (this.cost * this.discount) / 100;
    this.form.patchValue({
      groupResRequest: {
        discountAmount: this.priceDiscount,
        discount: this.discount,
      },
    });
  }
  onCreditCardSelected(e: any) {
    // console.log('Thẻ tín dụng được chọn:', e.value); // Debug
    this.selectedCreditCard = e.value;
  }

  calculateNights(startDate: Date | null, endDate: Date | null): number {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end.getTime() - start.getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
  }

  onNightsChange() {
    this.changePrice = false;
    const nights = this.form.get('groupResRequest.nights')?.value;
    var departureDate = new Date(
      this.form.get('groupResRequest.arrivalDate')?.value
    );
    departureDate.setDate(departureDate.getDate() + nights);
    this.form
      .get('groupResRequest.departureDate')
      ?.setValue(departureDate, { emitEvent: false });
    this.availableDate().subscribe(
      (res) => {
        if (res) {
          this.previousValues.departureDate = this.form.get(
            'groupResRequest.departureDate'
          )?.value;
          this.previousValues.nights = this.form.get(
            'groupResRequest.nights'
          )?.value;
          this.updateDataSource();
        } else {
          this.changePrice = true;
          this.form.patchValue(
            {
              groupResRequest: {
                departureDate: this.previousValues.departureDate,
                nights: this.previousValues.nights,
              },
            },
            { emitEvent: false }
          );
        }
      },
      (error) => {
        const msg = error?.error?.message || error?.message || 'Không thể cập nhật ngày!';
        Swal.fire({
          icon: 'warning',
          title: 'Không thể thay đổi ngày',
          text: msg,
          confirmButtonText: 'OK',
        });

        this.changePrice = true;
        this.form.patchValue(
          {
            groupResRequest: {
              departureDate: this.previousValues.departureDate,
              nights: this.previousValues.nights,
            },
          },
          { emitEvent: false }
        );
      }
    );
  }

  formatDateToCustom(dateStr: Date): string {
    const date = new Date(dateStr);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}T00:00:00.000Z`;
  }

  updateNight() {
    this.form
      .get('groupResRequest.nights')
      ?.setValue(
        this.calculateNights(
          this.form.get('groupResRequest.arrivalDate')?.value,
          this.form.get('groupResRequest.departureDate')?.value
        ),
        { emitEvent: false }
      );
  }
  // Mở dialog Select Room
  openSelectRoomDialog() {
    this.isOpenSelectRoom = true;
  }
  getBoolValue = (rowData: any) => {
    return rowData.manager === 1;
  };

  setBoolValue = (rowData: any, value: boolean) => {
    rowData.manager = value ? 1 : 0;
  };

  // Đóng dialog Select Room
  closeSelectRoomDialog() {
    this.isOpenSelectRoom = false;
  }
  // groupReservation.component.ts
  handleGroupDataConfirmed(updatedGuestList: any[]) {
    if (this.isUpdate) {
      this.groupGuestListUpdate = updatedGuestList;
      this.dataSource = [...this.groupGuestList, ...updatedGuestList];
    } else {
      this.groupGuestList = updatedGuestList;
      this.dataSource = [...updatedGuestList];
    }
    this.changePrice = false;
    this.updatePeoPleAndCost();
  }
  updatePeoPleAndCost() {
    let totalRate = 0;
    let totalAdults = 0;
    let totalChildren = 0;
    const groupedRooms = new Map<
      string,
      { adults: number; children: number }
    >();
    // const nights = this.form.get('groupResRequest.nights')?.value || 1;
    this.cost = 0;
    // console.log('data source:', this.dataSource);
    this.dataSource.forEach((guest) => {
      const key = guest.roomCode;

      if (!groupedRooms.has(key)) {
        totalRate += guest.nightRate || 0;
        totalAdults += guest.noAdults || 0;
        totalChildren += guest.noChildren || 0;
        this.cost += guest.totalRate;
        groupedRooms.set(key, {
          adults: guest.noAdults,
          children: guest.noChildren,
        });
      }
    });

    const totalRooms = groupedRooms.size;
    const currentCredit = this.form.get('groupResRequest.credit')?.value || 0;

    // Calculate discount first
    this.calculatePriceDiscount();

    this.form.get('groupResRequest')!.patchValue({
      nightRate: totalRate,
      balancedue: this.cost - this.priceDiscount - currentCredit,
      totalRate: this.cost,
      adults: totalAdults,
      children: totalChildren,
      rooms: totalRooms,
    });
  }

  checkIfToday(date: any): boolean {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() <= today.getTime();
  }
  onSubmit(formGroup: any, exit: boolean) {
    const result = formGroup.instance.validate();

    if (result.isValid) {
      if (!this.isUpdate && this.dataSource.length == 0) {
        Swal.fire({
          icon: 'warning',
          title: 'Thông báo',
          text: 'Chưa có phòng nào được chọn!',
        });
        return;
      }
      const reservationsArray = this.form.get(
        'reservationsRequest'
      ) as FormArray;
      const oldLinkGuestArray = this.form.get('oldLinkGuest') as FormArray;
      const roomArray = this.form.get('roomData') as FormArray;
      reservationsArray.clear();
      roomArray.clear();
      if (this.isUpdate) {
        this.groupGuestListUpdate.forEach((item) => {
          item.arrivalDate = this.formatDateToCustom(item.arrivalDate);
          item.departureDate = this.formatDateToCustom(item.departureDate);
          reservationsArray.push(this.fb.group(item));
        });
        this.groupGuestList.forEach((item) => {
          item.arrivalDate = this.formatDateToCustom(item.arrivalDate);
          item.departureDate = this.formatDateToCustom(item.departureDate);
          oldLinkGuestArray.push(this.fb.group(item));
        });
      } else {
        this.dataSource.forEach((item) => {
          item.arrivalDate = this.formatDateToCustom(item.arrivalDate);
          item.departureDate = this.formatDateToCustom(item.departureDate);
          reservationsArray.push(this.fb.group(item));
        });
      }
      this.roomData.forEach((item) => {
        (item.childRooms || []).forEach((room: any) => {
          if (room.selected === true) {
            roomArray.push(this.fb.group(room));
          }
        });
      });
      var arrivalDate = this.form.get('groupResRequest.arrivalDate');
      arrivalDate?.setValue(this.formatDateToCustom(arrivalDate?.value), {
        emitEvent: false,
      });
      var departureDate = this.form.get('groupResRequest.departureDate');
      departureDate?.setValue(this.formatDateToCustom(departureDate?.value), {
        emitEvent: false,
      });
      var arrivalTime = this.timeStringToSeconds(
        this.form.get('groupResRequest.arrivalTime')?.value
      );
      var departureTime = this.timeStringToSeconds(
        this.form.get('groupResRequest.departureTime')?.value
      );
      var request = this.form.value;
      request.groupResRequest.arrivalTime = arrivalTime;
      request.groupResRequest.departureTime = departureTime;
      // Chuyển boolean -> 0/1 theo yêu cầu backend
      try {
        request.groupResRequest.tranferRoom = this.boolToNum(
          this.form.get('groupResRequest.tranferRoom')?.value
        );
        request.groupResRequest.tranferService = this.boolToNum(
          this.form.get('groupResRequest.tranferService')?.value
        );
      } catch { }
      // request.groupResRequest.discountPercent = this.discount;
      this.groupResService
        .createOrUpdateGroupReservation(request, this.isUpdate)
        .subscribe(
          (response) => {
            Swal.fire({
              icon: 'success',
              title: 'Quản lý khách đoàn!',
              text: response.message,
              timer: 2000,
              showConfirmButton: false,
            }).then(() => {
              if (exit) {
                this.router.go('/dashboard');
                return; // Prevent continuing to router.go
              }
              const resCode = this.form.get('groupResRequest.resCode')?.value;
              const id = response.id;

              const payload: any = {
                resCode: resCode,
                id: id
              };
              const token = this.encodeHintsToBase64Url(payload);

              this.router.go('/dashboard/groupReservation', {
                payload: token
              });

              this.isUpdate = true;
              this.changePrice = true;
              this.roomData = [];

              this.khoiTao(resCode, id);
            });
          },
          (error) => {
            if (error.status === 400 && error.error && error.error.id == 0) {
              Swal.fire({
                icon: 'warning',
                title: 'Thông báo từ hệ thống',
                text: error.error.message,
              });

              this.groupResService.getMaxResCode().subscribe((res) => {
                res += 1;
                let padded = res.toString().padStart(5, '0');
                this.form.patchValue({
                  groupResRequest: {
                    resCode: padded,
                  },
                });
              });
            } else {
              Swal.fire({
                icon: 'error',
                title: 'Lỗi',
                text: error.error.message,
              });
            }
          }
        );
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Lỗi',
        text: 'Vui lòng kiểm tra lại thông tin.',
      });
    }
  }
  timeStringToSeconds(timeStr: string): number {
    if (!timeStr) return 0;
    const parts = timeStr.split(':').map(Number);
    const hours = parts[0] || 0;
    const minutes = parts[1] || 0;
    const seconds = parts[2] || 0;
    // alert(`${hours}, ${minutes}, ${seconds}`);
    return hours * 3600 + minutes * 60 + seconds;
  }
  secondsToTimeString(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    // Nếu muốn chỉ "HH:mm", bỏ phần `secs`
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
      2,
      '0'
    )}:${String(secs).padStart(2, '0')}`;
  }
  onTimeTextBoxChanged(e: any, controlName: string): void {
    let value = String(e?.value ?? '');
    // console.log('Time value:', value);

    if (/^\d{ 6 } $ /.test(value)) {
      value = `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4)}`;
    }

    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
      const [hh, mm, ss] = value.split(':').map(Number);
      const isValid =
        hh >= 0 && hh < 24 && mm >= 0 && mm < 60 && ss >= 0 && ss < 60;

      this.form.get(controlName)?.setValue(isValid ? value : '');
    } else {
      this.form.get(controlName)?.setValue('');
    }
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
  onGroupFormClosed() {
    this.openLinkGuest = false;
  }
  onGroupDataConfirmed(updatedGuestList: any[]) {
    this.openLinkGuest = false;
    if (this.isUpdate) {
      this.groupGuestListUpdate = updatedGuestList;

      this.roomData.forEach((group) => {
        group.childRooms.forEach((room: any) => {
          room.selected = this.groupGuestListUpdate.some(
            (guest) => guest.roomCode === room.roomCode
          );
        });
        group.selected = group.childRooms.filter((r: any) => r.selected).length;
        group.remaining = group.available - group.selected;
      });
      this.dataSource = [...this.groupGuestList, ...this.groupGuestListUpdate];
    } else {
      this.groupGuestList = updatedGuestList;
      this.roomData.forEach((group) => {
        group.childRooms.forEach((room: any) => {
          room.selected = this.groupGuestList.some(
            (guest) => guest.roomCode === room.roomCode
          );
        });
        group.selected = group.childRooms.filter((r: any) => r.selected).length;
        group.remaining = group.available - group.selected;
      });
      this.dataSource = [...this.groupGuestList];
    }
    this.updatePeoPleAndCost();
  }

  notifyUpdate() {
    Swal.fire({
      icon: 'info',
      title: 'Thông báo',
      text: 'Vui lòng cập nhật thông tin trước khi thực hiện thao tác này.',
    });
  }

  exit() {
    this.router.go('/dashboard');
  }

  ngOnDestroy(): void {
    const id = this.form.get('groupResRequest.id')?.value;

    if (id) {
      this.unlockReservation(id);
    }

    // Disconnect WS (will trigger auto-unlock on server as backup)
    if (this.wsSubscription) {
      this.wsSubscription.unsubscribe();
    }
    this.webSocketService.disconnect();
  }

  @HostListener('window:beforeunload')
  handleBeforeUnload() {
    const id = this.form.get('groupResRequest.id')?.value;
    if (id) {
      // Best effort unlock on close
      this.unlockReservation(id);
    }
  }

  unlockReservation(id: any) {
    this.webSocketService.sendMessage({
      action: 'UNLOCK',
      id: Number(id),
      resType: 2
    });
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

  // Base64URL encode helper (no padding, URL-safe)
  private encodeHintsToBase64Url(hints: any): string {
    try {
      const json = JSON.stringify(hints);
      const base64 = btoa(unescape(encodeURIComponent(json)));
      return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    } catch (e) {
      console.warn('encodeHintsToBase64Url failed, fallback to empty', e);
      return '';
    }
  }
}

