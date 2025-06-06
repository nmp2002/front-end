import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { EventEmitter, Output } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';

import { ReservationsService } from '../../../_services/reservations.service';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblGuestType } from '../../../model/TblGuestType';
import { TblBorderGate } from '../../../model/TblBorderGate';
import { ActivatedRoute } from '@angular/router';
import { TblNationality } from '../../../model/TblNationality';
import { DxDataGridComponent } from 'devextreme-angular';
import { TblRooms } from '../../../model/tblRooms';
import { TblPaymentOptions } from '../../../model/TblPaymentOptions';
import { TblCreditCard } from '../../../model/TblCreditCard';
import { TblRateType } from '../../../model/TblRateType';
import { TblDiscounts } from '../../../model/tblDiscounts';
import { Router } from '@angular/router';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
import { TblBookingSource } from 'src/app/model/TblBookingSource';

@Component({
  selector: 'app-group-reservation',
  templateUrl: './groupReservation.component.html',
  styleUrls: ['./groupReservation.component.scss'],
})
export class GroupReservationComponent implements OnInit {
  [x: string]: any;
  @Output() bookingSuccess = new EventEmitter<any>();
  form: FormGroup;
  rooms: TblRooms[] = [];
  @ViewChild('grid', { static: false }) grid!: DxDataGridComponent;
  guests: any[] = [];
  selectedGuestIndex: number | null = null;
  selectedRowKeys: number[] = [];
  isFindCustomerModalOpen = false;
  isPopupVisible = false;
  showRackRateDialog = false;
  showDepositDialog = false;
  selectedGuest: any = null;
  selectedRoom: number | null = null;
  selectedRoomId: number | null = null;
  isRoomDropdownOpened = false;
  isReadOnly = true;
  isUpdate = false;
  currentRoomInfo: any;
  groupGuestList: any[] = [];
  isGroupFormVisible = true;
  selectMoneyType = [
    { id: 0, name: 'VNĐ' },
    { id: 1, name: 'Dollar' },
  ];
  selectedPaymentType: any;
  selectedCreditCard: any;
  previousDepartureDate: Date | null = null; // Lưu ngày đi trước đó
  previousarrivalDate: Date | null = null; // Lưu ngày đi trước đó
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
  dataDiscount: {
    id: number | undefined;
    name: string | undefined;
    discount: number | undefined;
  }[] = [];
  dataSource: any[] = [];
  roomData: any[] = [];
  isAll = false;
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private reservationsService: ReservationsService,
    private groupResService: GroupReservationsService,
    private router: Router
  ) {
    this.form = this.fb.group({
      groupResRequest: this.fb.group({
        resCode: [null],
        groupCode: [null],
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
          guestTypeId: [null],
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
        company: this.fb.group({
          id: [null],
          code: [null],
          name: [null],
          countryId: [null],
          regionId: [null],
          address: [null],
          phone: [null],
          fax: [null],
          email: [null],
          website: [null],
          note: [null],
          taxCode: [null],
          companyType: [null],
        }),
        guestTypeId: [4],
        arrivalDate: [null],
        departureDate: [null],
        arrivalTime: [null],
        departureTime: [null],
        nights: [null],
        status: [null],
        rooms: [0],
        adults: [0],
        children: [0],
        extraBedQty: [null],
        extraBedPrice: [null],
        extraPersonQty: [null],
        extraPersonPrice: [null],
        rateTypeId: [null],
        nightRate: [null],
        totalRate: [0],
        currencyId: [0],
        discountId: [null],
        discount: [null],
        subTotal: [null],
        tax: [null],
        taxTotal: [null],
        depositPaid: [null],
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
        balancedue: [1],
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
      reservationsRequest: this.fb.array([
        {
          id: [null],
          resCode: [null],
          guestId: [null],
          guestName: [null],
          guestTypeId: [null],
          groupId: [null],
          roomId: [null],
          roomNo: [null],
          status: [null],
          fromDate: [null],
          toDate: [null],
          arrivalDate: [null],
          departureDate: [null],
          arrivalTime: [null],
          departureTime: [null],
          nights: [null],
          noAdults: [null],
          noChildren: [null],
          extraBedQty: [null],
          extraBedPrice: [null],
          extras: [null],
          extraPersonQty: [null],
          extraPersonPrice: [null],
          extrasPerson: [null],
          rateTypeId: [null],
          nightRate: [null],
          totalRate: [null],
          currencyId: [null],
          rateId: [null],
          discountId: [null],
          discount: [null],
          tax: [null],
          taxTotal: [null],
          depositPaid: [null],
          totalDue: [null],
          credit: [null],
          blankDue: [null],
          isLockMove: [null],
          isWait: [null],
          isCancel: [null],
          isDelete: [null],
          isConfirmed: [null],
          earlyCheckIn: [null],
          note: [null],
          vehicleRegisId: [null],
          referralId: [null],
          bookerId: [null],
          commission: [null],
          locked: [null],
          vat: [null],
          service: [null],
          tranToId: [null],
          groupResId: [null],
          bookingManagerId: [null],
          dateCreate: [null],
          bookingId: [null],
          moveFromId: [null],
          business: [null],
          tourist: [null],
          hArrivalDate: [null],
          hArrivalTime: [null],
          hDepartureDate: [null],
          hDepartureTime: [null],
          hNote: [null],
          companyId: [null],
          marketSourceId: [null],
          bookingSourceId: [null],
          consign: [null],
          isEdit: [null],
          isChecked: [null],
          dateChecked: [null],
          timeChecked: [null],
          overstay: [null],
          understay: [null],
          exDepartureDate: [null],
          noBreakfast: [null],
          hiddenRate: [null],
          showName: [null],
          lateCheckOut: [null],
          isRatePerHours: [null],
          isBreakfast: [null],
          confirmNum: [null],
          externalFolioNumber: [null],
          shareNum: [null],
          folioSubNum: [null],
          checkInDate: [null],
          checkInTime: [null],
          checkInId: [null],
          checkOutDate: [null],
          checkOutTime: [null],
          checkOutId: [null],
          createdId: [null],
          createdDate: [null],
          createdTime: [null],
          updatedId: [null],
          updatedDate: [null],
          updatedTime: [null],
          cancelId: [null],
          cancelCharge: [null],
          cancelDate: [null],
          cancelTime: [null],
          cancelNote: [null],
          deleteId: [null],
          deleteDate: [null],
          deleteTime: [null],
          deleteNote: [null],
          isSmoker: [null],
          isNoShow: [null],
          isHouseUse: [null],
          isComplimentary: [null],
          isRoomChargeToGroup: [null],
          isPackageToGroup: [null],
          isUpdateExRateAtCi: [null],
          isNoPost: [null],
          arrivalAirDate: [null],
          arrivalAirTime: [null],
          arrivalAirCode: [null],
          arrivalAirFlight: [null],
          departureAirDate: [null],
          departureAirTime: [null],
          departureAirCode: [null],
          departureAirFlight: [null],
        },
      ]),
      nationalityRequest: this.fb.group({
        id: [null],
        code: [''],
        name: [''],
        nameEnglish: [''],
        continentId: [''],
        isDefault: [0],
        pos: [0],
        active: [1],
        nameVn: [''],
      }),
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

  ngAfterViewInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['resCode']) {
        this.groupResService.findById(params['resCode']).subscribe((res) => {
          if (res === null) {
            this.router.navigate(['/404']);
          }
          this.isUpdate = true;
          let a = res.groupResRequest.resCode;
          res.groupResRequest.resCode = a.toString().padStart(5, '0');
          this.form.patchValue(res);
          // console.log('form:', this.form.value);

          this.groupGuestList = res.reservationsRequest;
          this.dataSource = [...this.groupGuestList];
        });
      } else if (params['arrivalDate'] && params['departureDate']) {
        this.groupResService.getMaxResCode().subscribe((res) => {
          res += 1;
          let padded = res.toString().padStart(5, '0');
          this.form.patchValue({
            groupResRequest: {
              resCode: padded,
              arrivalDate: params['arrivalDate'],
              departureDate: params['departureDate'],
              nights: this.calculateNights(
                new Date(params['arrivalDate']),
                new Date(params['departureDate'])
              ),
            },
          });
        });
      }
    });
    // this.loadRoomData();
    this.listenToFormChanges();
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
  handleFormChange(field: string) {
    if (field == 'departureDate' || field == 'arrivalDate') {
      this.updateNight();
    } else if (field == 'nights') {
      this.onNightsChange();
    }
    this.updateDataSource();
  }
  updateDataSource() {
    const arrivalDate = this.form.get('groupResRequest.arrivalDate')?.value;
    const departureDate = this.form.get('groupResRequest.departureDate')?.value;
    const nights = this.form.get('groupResRequest.nights')?.value;
    this.dataSource = this.dataSource.map((row) => {
      return {
        ...row,
        arrivalDate: arrivalDate,
        departureDate: departureDate,
        nights: nights,
      };
    });
    this.groupGuestList = this.dataSource;
  }

  updateDataField(fieldName: string, value: any): void {
    this.form.get(fieldName)?.setValue(value);
  }
  removeSpecialCharacters(event: any, fieldName: string): void {
    const input = event.event.target as HTMLInputElement;
    // Chỉ cho phép chữ cái (bao gồm tiếng Việt), số và khoảng trắng
    input.value = input.value.replace(/[^a-zA-Z0-9\s\u00C0-\u1EF9]/g, '');
    this.form.get(fieldName)?.setValue(input.value); // Cập nhật giá trị vào form
  }

  handleRowUpdated(e: any) {
    const updatedRow = e.data;
    const roomNo = updatedRow.roomNo;
    const sameRoomRows = this.dataSource.filter((row) => row.roomNo == roomNo);
    //console.log("same room:", sameRoomRows);

    if (updatedRow.manager) {
      sameRoomRows.forEach((row) => {
        if (row != updatedRow) row.manager = false;
      });
    } else {
      if (sameRoomRows.length == 1) {
        updatedRow.manager = true;
      } else {
        const newRep = sameRoomRows.find(
          (row) => row != updatedRow && row.manager
        );
        if (!newRep) {
          const fallbackRow = sameRoomRows.find((row) => row != updatedRow);
          if (fallbackRow) fallbackRow.manager = true;
        }
      }
    }

    this.dataSource = [...this.dataSource];
    this.groupGuestList = this.dataSource;
  }

  onNationalityChange(event: any) {
    if (event && event.value) {
      this.form.patchValue({
        guest: {
          nationalityId: event.value,
        },
      });
      console.log('Nationality ID updated:', event.value);
    }
  }

  loadMarketSources(): void {
    this.reservationsService.getMarketSource().subscribe(
      (data: TblMarketSource[]) => {
        this.dataMarketSource = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu market source:', error);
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
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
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
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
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
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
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
        console.log('Phương thức thanh toán:', this.dataPayment);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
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

  loadRateType(): void {
    this.reservationsService.getRateType().subscribe(
      (data: TblRateType[]) => {
        this.dataRateType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));

        console.log('Danh sách mệnh giá:', this.dataRateType);

        // ✅ Gán id mặc định là 2 nếu tồn tại trong danh sách
        const defaultRateType = this.dataRateType.find((rt) => rt.id === 2);
        if (defaultRateType) {
          this.rateTypeId = 2; // hoặc this.form.get('rateTypeId').setValue(2) nếu dùng Reactive Form
        }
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
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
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
        console.log('Danh sách mệnh giá:', this.dataDiscount);
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  onPaymentTypeChanged(e: any) {
    console.log('Giá trị được chọn:', e.value);
    this.selectedPaymentType = e.value;

    if (this.selectedPaymentType === 9) {
      // Nếu chọn "Card" (có id = 9)
      console.log('Gọi loadCredit()...');
      this.loadCredit();
    } else {
      console.log('Không phải phương thức ID = 9, xóa dataCredit');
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
    const nights = this.form.get('nights')?.value || 1;
    this.priceDiscount = (this.cost * nights * this.discount) / 100;
  }
  onCreditCardSelected(e: any) {
    console.log('Thẻ tín dụng được chọn:', e.value); // Debug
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
    const nights = this.form.get('groupResRequest.nights')?.value;
    var departureDate = new Date(
      this.form.get('groupResRequest.arrivalDate')?.value
    );
    departureDate.setDate(departureDate.getDate() + nights);
    this.form
      .get('groupResRequest.departureDate')
      ?.setValue(departureDate, { emitEvent: false });
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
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
  onCostUpdated(newCost: number) {
    // console.log('📌 Giá mới cập nhật từ con:', newCost);
    this.cost = newCost; // Cập nhật cost
  }
  // Mở dialog Select Room
  openSelectRoomDialog() {
    this.isOpenSelectRoom = true;
  }

  // Đóng dialog Select Room
  closeSelectRoomDialog() {
    this.isOpenSelectRoom = false;
  }
  // groupReservation.component.ts
  handleGroupDataConfirmed(updatedGuestList: any[]) {
    this.groupGuestList = updatedGuestList;
    this.isGroupFormVisible = false;
    this.dataSource = [...updatedGuestList];
    // console.log('dataSource group reservation:', updatedGuestList);
  }
  onSubmit(formGroup: any) {
    const result = formGroup.instance.validate();
    if (result.isValid) {
      
    } 
  }

  exit() {
    this.router.navigate(['/']);
  }
}
