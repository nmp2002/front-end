import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { EventEmitter, Output } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { DepositModalComponent } from './deposit-modal/deposit-modal.component';

import { DxListComponent } from 'devextreme-angular';
import { ChangeDetectorRef } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { TblCity } from '../../../model/tblCity';
import { TblReservations } from '../../../model/TblReservations';
import { ValueChangedEvent } from 'devextreme/ui/text_box';
import { ReservationsService } from '../../../_services/reservations.service';
import { TblLinkGuests } from '../../../model/tblLinkGuests';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblGuestType } from '../../../model/TblGuestType';
import { TblBorderGate } from '../../../model/TblBorderGate';
import { ActivatedRoute } from '@angular/router';
import { TblNationality } from '../../../model/TblNationality';
import { debounceTime } from 'rxjs';
import * as moment from 'moment';
import Swal from 'sweetalert2';
import { DxDataGridComponent } from 'devextreme-angular';
import { RoomsService } from '../../../_services/rooms.service';
import { TblRooms } from '../../../model/tblRooms';
import { TblPaymentOptions } from '../../../model/TblPaymentOptions';
import { TblCreditCard } from '../../../model/TblCreditCard';
import { TblRateType } from '../../../model/TblRateType';
import { TblDiscounts } from '../../../model/tblDiscounts';
import { Router } from '@angular/router';
import { RackRateComponent } from './rackRate/rackrate.component';
import { HorizontalAlignment } from 'devextreme/common';
import { TblBookingSource } from 'src/app/model/TblBookingSource';
import { TblRegion } from 'src/app/model/TblRegion';
import { TblCompanies } from 'src/app/model/TblCompanies';

@Component({
  selector: 'app-reservation',
  templateUrl: './Reservation.component.html',
  styleUrls: ['./Reservation.component.scss']
})
export class ReservationComponent implements OnInit {
  [x: string]: any;
  @Output() bookingSuccess = new EventEmitter<any>();
  form: FormGroup;
  rooms: TblRooms[] = [];
  allRooms: TblRooms[] = [];

  isEditGuestModalOpen: boolean = false; // Trạng thái mở modal
  editGuestForm: FormGroup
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
  isUpdate = false;
  minDate: Date = new Date();
  savedRackRateDetails: any[] = [];
  rackRateData: any[] = [];
  currentRoomInfo: any;

  roomColumns = [
    { dataField: 'roomNo', caption: 'Phòng số', alignment: 'left' as HorizontalAlignment },
    { dataField: 'roomTypeName', caption: 'Loại phòng' },
    {
      dataField: 'status',
      caption: 'Trạng thái',
      calculateCellValue: (rowData: any) => {
        if (this.currentRoomInfo && rowData.id === this.currentRoomInfo.id) {
          return 'Đang được chọn';
        }
        return 'Còn trống';
      }
    }
  ];
  isRoomSelectionDisabled: boolean = false;
  selectedPaymentType: any;
  selectedCreditCard: any;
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
  dataMarketSource: { id: number | undefined; name: string | undefined }[] = [];
  dataGuestType: { id: number | undefined; name: string | undefined }[] = [];
  dataBorderGate: { id: number | undefined; name: string | undefined }[] = [];
  dataNationality: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataRateType: { id: number | undefined; name: string | undefined }[] = [];
  dataDiscount: { id: number | undefined; name: string | undefined; discount: number | undefined }[] = [];
  dataRegion: { id: number | undefined; name: string | undefined }[] = [];
  dataCompanies:{ id: number | undefined; name: string | undefined }[] = [];
  dataBookingSource: { id: number | undefined; name: string | undefined }[] = [];
  isTodayArrival = false;
  constructor(private fb: FormBuilder,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private cdRef: ChangeDetectorRef,
    private roomsService: RoomsService,
    private reservationsService: ReservationsService,
    private router: Router
  ) {

    this.form = this.fb.group({
      resCode: [''],
      firstName: [''],
      guestId: [''],
      roomNo: ['1'],
      status: ['1'],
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
      noiBanPhong: [''],
      mail: [''],
      ghiChu: [''],
      theTT: [''],
      loaiKhach: [''],
      arrivalDate: [],
      departureDate: [],
      nights: [''],
      roomId: [null, Validators.required],
      noBreakfast: [null],
      id: [null],
      guest: this.fb.group({
        id: [null],
        firstName: [''],
        lastName: [''],
        guestTypeId: [''],
        gender: [''],
        phone: [''],
        job: [''],
        mail: [''],
        personType: [''],
        nationalityId: [''],
        birthday: [''],
        address: [''],
        visaNo: [''],
        visaFromDate: [''],
        visaToDate: [''],
        visaFree: [''],
        xncNo: [''],
        note: [''],
        identifyNo: ['']
      }),
      guests: this.fb.array([
        this.createGuest({ daiDien: true, firstName: '', gender: 'Nam', idNumber: '', birthday: '', nationalityId: '', address: '', job: '', phone: '', mail: '', note: '', guestTypeId: '', visaNo: '', visaFromDate: '', visaToDate: '', visaFree: '', xncNo: '', identifyNo: '', personType: 'Người lớn' }) // Người đại diện mặc định
      ]),
      linkGuests: this.fb.array([
        this.createLinkGuest() // có thể truyền dữ liệu vào nếu cần
      ]),
      marketSourceId: [null],
      noAdults: [1],   // Mặc định 1 người lớn
      noChildren: [0], // Mặc định 0 trẻ em
      fromDate: [null],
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
      tax: [null],
      note: [''],
      companyId: [null],
      bookingSourceId: [null],
      confirmNum: [null],
      earlyCheckIn: [''],
      lateCheckout: ['1'],
      isBreakfast: [null],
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
    });

  }
  ngOnInit(): void {
    this.initForm();
    this.loadMasterData();
    this.handleQueryParams();
    this.listenToReservationChanges();
    this.selectDefaultRepresentative();
    this.listenToFormChanges();
    this.updateGuestList();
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
  }

  handleQueryParams() {
    this.route.queryParams.subscribe(params => {
      if (!params) return;

      const resCode = params['resCode'];
      if (resCode) this.loadReservationData(resCode);
      const arrivalDate = params['arrivalDate'] ? new Date(params['arrivalDate']) : null;
      const departureDate = params['departureDate'] ? new Date(params['departureDate']) : null;
      const nights = this.calculateNights(arrivalDate, departureDate);

      this.form.patchValue({
        resCode: resCode || '',
        arrivalDate,
        departureDate,
        roomId: params['roomId'] || '',
        nights: isNaN(nights) ? 1 : nights
      });
      if (arrivalDate && departureDate) this.getAvailableRooms(false);

      // Sau khi patch xong thì kiểm tra ngày hôm nay
      this.isTodayArrival = this.checkIfToday(arrivalDate);

      // Gán các giá trị trước đó
      this.previousArrivalDate = arrivalDate;
      this.previousDepartureDate = departureDate;
      this.previousNights = nights;
      this.previousRoomId = params['roomId'] || '';
    });
  }

  listenToReservationChanges() {
    this.roomsService.getRooms().subscribe((data) => {
      this.allRooms = data;
    });

    this.form.get('roomId')?.valueChanges.subscribe(value => {
      if (value === null || value === undefined || value === '') {
        if (this.previousRoomId !== null && this.previousRoomId !== undefined) {
          this.form.get('roomId')!.setValue(this.previousRoomId, { emitEvent: false });
        }
        return;
      }

      const inputRoomId = +value;

      const existsInAllRooms = this.allRooms?.some(room => room.id === inputRoomId);
      const existsInAvailableRooms = this.rooms?.some(room => room.id === inputRoomId);

      if (!existsInAllRooms) {
        Swal.fire({
          icon: 'error',
          title: 'Phòng không tồn tại!',
          text: 'Hãy chọn phòng có trong danh sách.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#3498db',
          customClass: {
            popup: 'custom-swal-popup',
            icon: 'custom-swal-icon-blue',
            title: 'custom-swal-title',
            confirmButton: 'custom-swal-button'
          }
        }).then(() => {
          this.form.get('roomId')!.setValue(this.previousRoomId, { emitEvent: false });
        });
      } else if (!existsInAvailableRooms) {
        Swal.fire({
          icon: 'warning',
          title: 'Phòng không còn trống!',
          text: 'Hãy chọn phòng có trong danh sách.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#3498db',
          customClass: {
            popup: 'custom-swal-popup',
            icon: 'custom-swal-icon-blue',
            title: 'custom-swal-title',
            confirmButton: 'custom-swal-button'
          }
        }).then(() => {
          this.form.get('roomId')!.setValue(this.previousRoomId, { emitEvent: false });
        });
      }
      else {
        this.previousRoomId = value;
        this.handleFormChange('roomId');
      }
    });

    this.form.get('arrivalDate')?.valueChanges.subscribe(date => {
      this.isTodayArrival = this.checkIfToday(date);
      this.handleFormChange('arrivalDate');
    });

    this.form.get('nights')?.valueChanges.subscribe(() => this.handleFormChange('nights'));
    this.form.get('departureDate')?.valueChanges.subscribe(() => this.handleFormChange('departureDate'));
    this.form.get('isBreakfast')?.valueChanges.subscribe((checked: boolean) => {
      const noBreakfastControl = this.form.get('noBreakfast');

      // Chuyển boolean thành 0/1 để gửi về backend đúng kiểu Long
      this.form.get('isBreakfast')?.setValue(checked ? 1 : 0, { emitEvent: false });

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



  }

  validateRoomSelection: (e: any) => boolean = () => true;

  checkIfToday(date: any): boolean {
    if (!date) return false;
    const today = new Date();
    const d = new Date(date);
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  }

  loadReservationData(resCode: number) {
    this.reservationsService.getReservationWithGuests(resCode).subscribe(
      (data: any) => {
        if (data && data.reservation) {
          const reservation = data.reservation;
          let guests = data.guests.map((guest: any) => ({
            ...guest,
            personType: guest.personType || 'Người lớn',
          }));
          const linkGuests = data.linkGuests || [];
          guests = guests.map((guest: any, index: number) => {
            const linkGuest = linkGuests.find((link: any) => link.guestId === guest.guestId);
            return {
              ...guest,
              gender: guest.gender === 1 ? 'Nam' : guest.gender === 2 ? 'Nữ' : 'Không xác định',
              daiDien: index === 0 ? true : false,
              arrivalDate: linkGuest ? linkGuest.arrivalDate : null,
              departureDate: linkGuest ? linkGuest.departureDate : null
            };
          });

          // Lưu trạng thái reservation
          const reservationStatus = reservation.status;
          console.log("Trạng thái reservation:", reservationStatus);

          // Thực hiện logic dựa trên trạng thái reservation
          if (reservationStatus === 1) {
            console.log("Reservation đã đặt phòng nhưng chưa check-in.");
            this.isRoomSelectionDisabled = false; // Cho phép chỉnh sửa
          } else if (reservationStatus === 3) {
            console.log("Reservation đã check-in.");
            this.isRoomSelectionDisabled = true; // Vô hiệu hóa chỉnh sửa
            this.form.get('arrivalDate')!.disable({ emitEvent: false });

          } else {
            console.log("Trạng thái reservation không xác định.");
            this.isRoomSelectionDisabled = false; // Mặc định cho phép chỉnh sửa
          }
          this.form.get('departureDate')!.disable({ emitEvent: false });
          this.skipRateTypeChange = true;

          // Gán rackRateData trước để xử lý cost, code
          this.rackRateData = data.rackRates || [];
          console.log("2", this.rackRateData);

          // Gán cost & code từ rackRate (nếu có)
          const matchedRackRate = this.rackRateData.find((r: any) => r.rateTypeId === reservation.rateTypeId);
          this.cost = matchedRackRate ? matchedRackRate.cost : reservation.nightRate || 0;
          this.code = matchedRackRate ? matchedRackRate.code : reservation.currencyCode || 'VND';
          console.log("⏰ Thời gian đến:", reservation.arrivalTime);
          console.log("⏰ Thời gian đi:", reservation.departureTime);

          this.form.patchValue({
            resCode: reservation.resCode,
            guestId: reservation.guestId,
            noAdults: reservation.noAdults,
            noChildren: reservation.noChildren,
            roomNo: reservation.roomNo,
            roomId: reservation.roomId,
            status: reservation.status,
            guestTypeId: reservation.guestTypeId,
            rateTypeId: reservation.rateTypeId,
            discountId: reservation.discountId,
            discount: reservation.discount,
            extraBedQty: reservation.extraBedQty,
            isBreakfast: reservation.isBreakfast,
            noBreakfast: reservation.noBreakfast,
            nightRate: reservation.nightRate,
            arrivalDate: new Date(reservation.arrivalDate),
            departureDate: new Date(reservation.departureDate),
            arrivalTime: (reservation.arrivalTime),
            departureTime: (reservation.departureTime),
            isConfirmed: reservation.isConfirmed,
          }, { emitEvent: false });

          console.log('✅ arrivalTime (form):', reservation.arrivalTime);
          console.log('✅ departureTime (form):', this.form.get('departureTime')?.value);
          const guestsArray = this.form.get('guests') as FormArray;
          guestsArray.clear();
          guests.forEach((guest: any) => {
            guestsArray.push(this.createGuest(guest));
          });

          const linkGuestsArray = this.form.get('linkGuests') as FormArray;
          linkGuestsArray.clear();

          linkGuests.forEach((linkGuest: any) => {
            linkGuestsArray.push(this.fb.group({
              id: [linkGuest.id || null],
              guestId: [linkGuest.guestId || null],
              fromDate: [linkGuest.fromDate || null],
              toDate: [linkGuest.toDate || null],
              arrivalDate: [linkGuest.arrivalDate || null],
              departureDate: [linkGuest.departureDate || null],
              nights: [linkGuest.nights || null],
              visaNo: [linkGuest.visaNo || ''],
              visaFromDate: [new Date(linkGuest.visaFromDate) || null],
              visaToDate: [linkGuest.visaToDate || null],
              extraBed: [linkGuest.extraBed || 0],
              extraPersonQty: [linkGuest.extraPersonQty || 0],
              extraPersonPrice: [linkGuest.extraPersonPrice || 0],
              visaTypeId: [linkGuest.visaTypeId || null],
              purposeOfEntryId: [linkGuest.purposeOfEntryId || null],
              visaFree: [linkGuest.visaFree || null],
            }));
          });

          console.log("giá trị link", linkGuestsArray.value);
          this.currentRoomInfo = {
            id: reservation.roomId,
            roomNo: reservation.roomNo,
            roomName: reservation.roomName || reservation.roomNo,
            status: 'Phòng hiện tại',
            nightRate: reservation.nightRate,
            totalDue: reservation.totalDue
          };
          console.log("giá trị current", this.currentRoomInfo);
          this.selectDefaultRepresentative();

          // Bật lại valueChanges
          this.form.get('departureDate')!.enable({ emitEvent: false });

          this.isUpdate = true;

          console.log("✅ Dữ liệu reservation đã load:", reservation);
          console.log("✅ Dữ liệu guests:", guests);
          console.log("✅ Cost:", this.cost, "Code:", this.code);

          // Cho phép gọi lại onRateTypeChange
          this.skipRateTypeChange = false;

          const rateTypeId = this.form.get('rateTypeId')?.value;
          if (rateTypeId !== undefined) {

            console.log("giá trị current 2", this.isUpdate);
          }
        }
      },
      (error: any) => {
        console.error('❌ Lỗi khi lấy dữ liệu đặt phòng:', error);
      }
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
      processedValue = lines.map(line => line.trimStart()).join('\n');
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

  secondsToDate(seconds: number | null | undefined): Date {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    if (typeof seconds === 'number' && !isNaN(seconds)) {
      date.setSeconds(seconds);
    }
    return date;
  }




  listenToFormChanges() {
    const linkGuestsArray = this.form.get('guests') as FormArray;

    if (!linkGuestsArray || this.selectedGuestIndex === null) return;

    // Lắng nghe thay đổi từng field trong form chính
    ['firstName', 'gender', 'identifyNo', 'visaNo', 'roomNo', 'mail', 'quocTichSelect']
      .forEach(field => {
        this.form.get(field)?.valueChanges.subscribe(value => {
          this.updateGuestField(field, value);
        });
      });

    // Lắng nghe thay đổi trong guest (FormGroup)
    const guestGroup = this.form.get('guest') as FormGroup;
    if (guestGroup) {
      guestGroup.get('birthday')?.valueChanges.subscribe(value => {
        this.updateGuestField('birthday', value);
      });

      guestGroup.get('firstname')?.valueChanges.subscribe(value => {
        this.updateGuestField('firstname', value);
      });
      guestGroup.get('nationalityId')?.valueChanges.subscribe(value => {
        this.updateGuestField('nationalityId', value);
      });
      guestGroup.get('guestTypeId')?.valueChanges.subscribe(value => {
        this.updateGuestField('guestTypeId', value);
      });
      guestGroup.get('address')?.valueChanges.subscribe(value => {
        this.updateGuestField('address', value);
      });
      guestGroup.get('job')?.valueChanges.subscribe(value => {
        this.updateGuestField('job', value);
      });
      guestGroup.get('phone')?.valueChanges.subscribe(value => {
        this.updateGuestField('phone', value);
      });
      guestGroup.get('mail')?.valueChanges.subscribe(value => {
        this.updateGuestField('mail', value);
      });
      guestGroup.get('note')?.valueChanges.subscribe(value => {
        this.updateGuestField('note', value);
      });
      guestGroup.get('visaNo')?.valueChanges.subscribe(value => {
        this.updateGuestField('visaNo', value);
      });
      guestGroup.get('visaFromDate')?.valueChanges.subscribe(value => {
        this.updateGuestField('visaFromDate', value);
      });
      guestGroup.get('visaToDate')?.valueChanges.subscribe(value => {
        this.updateGuestField('visaFToDate', value);
      });
      guestGroup.get('xncNo')?.valueChanges.subscribe(value => {
        this.updateGuestField('xncNo', value);
      });
      guestGroup.get('identifyNo')?.valueChanges.subscribe(value => {
        this.updateGuestField('identifyNo', value);
      });
      guestGroup.get('personType')?.valueChanges.subscribe(value => {
        this.updateGuestField('personType', value);
      });
    }
  }

  deleteGuest(guest: any): void {
    Swal.fire({
      title: 'Xác nhận xoá',
      text: `Bạn có chắc muốn xoá khách "${guest.firstName}" khỏi phòng không?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xoá',
      cancelButtonText: 'Huỷ',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6'
    }).then((result) => {
      if (result.isConfirmed) {
        const guestsArray = this.form.get('guests') as FormArray;
        const index = guestsArray.value.findIndex((g: any) => g.guestId === guest.guestId);

        if (index !== -1) {
          guestsArray.removeAt(index);
          console.log('Guest deleted:', guest);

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
            console.log('Đặt lại đại diện cho:', firstGuestControl.value);
          }

          console.log('Updated noAdults:', currentNoAdults, 'noChildren:', currentNoChildren);

          Swal.fire({
            icon: 'success',
            title: 'Đã xoá!',
            text: 'Khách đã được xoá khỏi phòng.',
            timer: 1500,
            showConfirmButton: false
          });
        }
      }
    });
  }


  // Hàm ánh xạ và cập nhật dữ liệu vào linkGuests
  updateGuestField(field: string, value: any) {
    const linkGuestsArray = this.form.get('guests') as FormArray;

    if (this.selectedGuestIndex !== null && linkGuestsArray.length > this.selectedGuestIndex) {
      const mappedField = this.mapField(field);
      linkGuestsArray.at(this.selectedGuestIndex).patchValue({ [mappedField]: value }, { emitEvent: false });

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
      visaToDate: 'visaToDate',
      xncNo: 'xncNo',

    };
    return mapping[field] || field;
  }

  selectDefaultRepresentative() {
    const linkGuestsArray = this.form.get('guests') as FormArray;
    if (linkGuestsArray && linkGuestsArray.length > 0) {
      // Tìm khách có `daiDien === true`
      const defaultGuestIndex = linkGuestsArray.value.findIndex((guest: any) => guest.daiDien === true);
      // Nếu không có khách đại diện, chọn khách đầu tiên
      this.selectedGuestIndex = defaultGuestIndex !== -1 ? defaultGuestIndex : 0;
      // Lấy thông tin khách được chọn
      const selectedGuestIndex = this.selectedGuestIndex ?? 0; // Nếu null, gán 0
      const selectedGuest = linkGuestsArray.at(selectedGuestIndex)?.value;
      if (selectedGuest) {
        // Cập nhật thông tin vào form
        this.form.patchValue({
          firstName: selectedGuest.firstName || '',
          gender: selectedGuest.gender || '',
          identifyNo: selectedGuest.idNumber || '',
          guest: {
            firstName: selectedGuest.firstName || '',
            birthday: selectedGuest.birthday || '',
            nationalityId: selectedGuest.nationalityId || '',
            guestTypeId: selectedGuest.guestTypeId || '',
            address: selectedGuest.address || '',
            job: selectedGuest.job || '',
            phone: selectedGuest.phone || '',
            mail: selectedGuest.mail || '',
            note: selectedGuest.note || '',
            visaNo: selectedGuest.visaNo || '',
            visaFromDate: selectedGuest.visaFromDate ? new Date(selectedGuest.visaFromDate) : null,
            visaToDate: selectedGuest.visaToDate ? new Date(selectedGuest.visaToDate) : null,
            xncNo: selectedGuest.xncNo || '',
            identifyNo: selectedGuest.identifyNo || '',
            personType: selectedGuest.personType || 'Người lớn'
          },
          dob: selectedGuest.dob ? new Date(selectedGuest.dob) : null,
        });
        this.selectedRowKeys = [selectedGuest.guestId];
      }
    }
  }
  onGuestSelectionChanged(e: any) {
    const selectedGuest = e.selectedRowsData?.[0] || null; // Lấy khách được chọn (hoặc null nếu không có)

    if (selectedGuest && selectedGuest.guestId) {
      const linkGuestsArray = this.form.get('guests')?.value ?? [];

      const foundIndex = linkGuestsArray.findIndex((guest: any) => guest.guestId === selectedGuest.guestId);
      this.selectedGuestIndex = foundIndex !== -1 ? foundIndex : null;

      this.form.patchValue({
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
          note: selectedGuest.note || '',
          visaNo: selectedGuest.visaNo || '',
          visaFromDate: selectedGuest.visaFromDate && !isNaN(Date.parse(selectedGuest.visaFromDate)) ? new Date(selectedGuest.visaFromDate) : null,
          visaToDate: selectedGuest.visaToDate && !isNaN(Date.parse(selectedGuest.visaToDate)) ? new Date(selectedGuest.visaToDate) : null,
          xncNo: selectedGuest.xncNo || '',
          identifyNo: selectedGuest.identifyNo || '',
          personType: selectedGuest.personType || 'Người lớn'
        },
        dob: selectedGuest.dob && !isNaN(Date.parse(selectedGuest.dob)) ? new Date(selectedGuest.dob) : null,
      }, { emitEvent: false });

      // ✅ Đảm bảo chỉ chọn 1 dòng và cập nhật lại
      this.selectedRowKeys = [selectedGuest.guestId];
      this.selectedRowKeys = [...this.selectedRowKeys];  // Ép cập nhật

    } else {
      // Nếu không có khách nào được chọn, xóa danh sách lựa chọn
      this.selectedRowKeys = [];
    }

    console.log("selectedRowKeys:", this.selectedRowKeys);
    console.log("giá trị select:", selectedGuest);
  }
  onTimeChanged(event: any, controlName: string): void {
    let time = event.value;
    console.log(`${controlName} changed to:`, time);
    console.log(`${controlName} type:`, typeof time);
    console.log(`${controlName} detailed type:`, Object.prototype.toString.call(time));

    let hours = 0, minutes = 0, seconds = 0;

    // Lấy giờ phút giây từ Date hoặc chuỗi date
    if (time instanceof Date) {
      hours = time.getHours();
      minutes = time.getMinutes();
      seconds = time.getSeconds();
    } else if (typeof time === 'string') {
      const parsed = new Date(time);
      if (!isNaN(parsed.getTime())) {
        hours = parsed.getHours();
        minutes = parsed.getMinutes();
        seconds = parsed.getSeconds();
      } else {
        console.error(`${controlName} invalid time string:`, time);
        return;
      }
    } else {
      console.error(`${controlName} unsupported type:`, time);
      return;
    }

    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    console.log(`${controlName} total seconds:`, totalSeconds);

    // Gán totalSeconds vào arrivalTime hoặc departureTime
    this.form.get(controlName)?.setValue(totalSeconds);
  }

  padZero(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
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

        currentGuestForm.patchValue({
          firstName: this.form.get('firstName')?.value,
          gender: this.form.get('gender')?.value,
          idNumber: this.form.get('identifyNo')?.value,
          birthday: this.form.get('guest')?.get('birthday')?.value,
          nationalityId: this.form.get('guest')?.get('nationalityId')?.value,
          address: this.form.get('guest')?.get('address')?.value,
          job: this.form.get('guest')?.get('job')?.value,
          phone: this.form.get('guest')?.get('phone')?.value,
          mail: this.form.get('guest')?.get('mail')?.value,
          note: this.form.get('guest')?.get('note')?.value,
          dob: this.form.get('dob')?.value,
          visaNo: this.form.get('guest')?.get('visaNo')?.value,
          visaFromDate: this.form.get('guest')?.get('visaFromDate')?.value,
          visaToDate: this.form.get('guest')?.get('visaToDate')?.value,
          xncNo: this.form.get('guest')?.get('xncNo')?.value,
          identifyNo: this.form.get('guest')?.get('identifyNo')?.value
        }, { emitEvent: false });
      }
    }

    this.refreshGuestList();
  }
  getArrivalDate = (rowData: any): string | null => {
    const linkGuestsArray = this.form.get('linkGuests')?.value || [];
    const linkGuest = linkGuestsArray.find((link: any) => link.guestId === rowData.guestId);
    if (linkGuest && linkGuest.arrivalDate) {
      const date = new Date(linkGuest.arrivalDate);
      return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
        .toString()
        .padStart(2, '0')}/${date.getFullYear()}`;
    }
    return null;
  };

  getDepartureDate = (rowData: any): string | null => {
    const linkGuestsArray = this.form.get('linkGuests')?.value || [];
    const linkGuest = linkGuestsArray.find((link: any) => link.guestId === rowData.guestId);
    if (linkGuest && linkGuest.departureDate) {
      const date = new Date(linkGuest.departureDate);
      return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
        .toString()
        .padStart(2, '0')}/${date.getFullYear()}`;
    }
    return null;
  };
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
      console.warn('Email không hợp lệ:', input);
      this.form.get('guest')?.get(controlName)?.setErrors({ invalidEmail: true });
    } else {
      this.form.get('guest')?.get(controlName)?.setValue(input);
    }
  }

  // Mở modal chỉnh sửa
  openEditGuestModal(guest: any): void {
    if (!guest) {
      console.error('Guest is undefined or null:', guest);
      return;
    }

    this.selectedGuest = guest;

    // Lấy giá trị từ calculateCellValue
    const arrivalDateStr = this.getArrivalDate(guest);
    const departureDateStr = this.getDepartureDate(guest);

    // Chuyển đổi chuỗi dd/MM/yyyy thành Date
    const parseDate = (dateStr: string | null): Date | null => {
      if (!dateStr) return null;
      const [day, month, year] = dateStr.split('/').map(Number);
      return new Date(year, month - 1, day);
    };

    const arrivalDate = parseDate(arrivalDateStr);
    const departureDate = parseDate(departureDateStr);

    // Kiểm tra nếu form đã được khởi tạo
    if (this.editGuestForm) {
      this.editGuestForm.patchValue({
        arrivalDate: arrivalDate,
        departureDate: departureDate,
      });
    } else {
      console.error('editGuestForm is not initialized.');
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

      console.log('Updated LinkGuests:', linkGuestsArray.value);

      // Tính toán giá trị nhỏ nhất của arrivalDate và lớn nhất của departureDate
      const linkGuests = linkGuestsArray.value;

      const minArrivalDate = linkGuests.reduce((minDate: Date | null, linkGuest: any) => {
        const guestArrivalDate = linkGuest.arrivalDate ? new Date(linkGuest.arrivalDate) : null;
        return guestArrivalDate && (!minDate || guestArrivalDate < minDate) ? guestArrivalDate : minDate;
      }, null);

      const maxDepartureDate = linkGuests.reduce((maxDate: Date | null, linkGuest: any) => {
        const guestDepartureDate = linkGuest.departureDate ? new Date(linkGuest.departureDate) : null;
        return guestDepartureDate && (!maxDate || guestDepartureDate > maxDate) ? guestDepartureDate : maxDate;
      }, null);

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
          const previousDepartureDate = this.previousDepartureDate; // Ngày đi cũ
          const isCurrentRoomAvailable = await this.checkCurrentRoomAvailability(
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
        this.form.get('arrivalDate')!.setValue(minArrivalDate, { emitEvent: false });
        this.form.get('departureDate')!.setValue(maxDepartureDate, { emitEvent: false });

        // Tính lại số đêm
        const nights = this.calculateNights(minArrivalDate, maxDepartureDate);
        this.form.get('nights')!.setValue(nights, { emitEvent: false });

        // Gọi handleFormChange để xử lý logic liên quan
        this.handleFormChange('dates'); // Truyền 'dates' để xử lý cả arrivalDate và departureDate
      }

      // Đóng modal
      this.closeEditGuestModal();
    }
  }
  updateGuestForm(event: any): void {
    const updatedData = event.data;
    const guestsArray = this.form.get('guests') as FormArray;
    const linkGuestsArray = this.form.get('linkGuests') as FormArray;

    const guestIndex = guestsArray.value.findIndex((guest: any) => guest.guestId === updatedData.guestId);
    const linkGuestIndex = linkGuestsArray.value.findIndex((link: any) => link.guestId === updatedData.guestId);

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
        const hasRepresentative = guestsArray.controls.some((ctrl) => ctrl.get('daiDien')?.value === true);

        // Nếu không ai là đại diện, gán khách hiện tại thành đại diện lại
        if (!hasRepresentative) {
          guestsArray.at(guestIndex).patchValue({ daiDien: true }, { emitEvent: false });
        }
      }
    }

    console.log('Updated Guests:', guestsArray.value); // Kiểm tra log xem dữ liệu có cập nhật không
    console.log('Updated LinkGuests:', linkGuestsArray.value); // Kiểm tra log xem dữ liệu có cập nhật không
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
      note: [initialData.note || ''],
      address: [initialData.address || ''],
      nationalityId: [initialData.nationalityId || ''],
      idNumber: [initialData.idNumber || ''],
      dob: [initialData.dob || ''],
      visaNo: [initialData.visaNo || ''],
      visaFromDate: [initialData.visaFromDate || ''],
      visaToDate: [initialData.visaToDate || ''],
      identifyNo: [initialData.identifyNo || ''],
      personType: [initialData.personType || 'Người lớn'],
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
      visaFromDate: [data?.visaFromDate || null],
      visaToDate: [data?.visaToDate || null],
      extraBed: [data?.extraBed || 0],
      extraPersonQty: [data?.extraPersonQty || 0],
      extraPersonPrice: [data?.extraPersonPrice || 0],
      visaTypeId: [data?.visaTypeId || null],
      purposeOfEntryId: [data?.purposeOfEntryId || null],
    });
  }

  // Thêm người lớn
  addAdult() {
    const currentAdults = this.form.get('noAdults')!.value;
    const updatedAdults = currentAdults + 1;
    this.form.patchValue({ noAdults: updatedAdults });

    const linkGuestsArray = this.form.get('guests') as FormArray;
    const newGuestForm = this.createGuest({
      daiDien: false,
      firstName: ``,
      gender: 'Nam',
      idNumber: '',
      birthday: '',
      personType: 'Người lớn'
    });

    linkGuestsArray.push(newGuestForm);
    this.refreshGuestList();
  }

  // Thêm trẻ em
  addChild() {
    const currentChildren = this.form.get('noChildren')!.value;
    const updatedChildren = currentChildren + 1;
    this.form.patchValue({ noChildren: updatedChildren });

    const linkGuestsArray = this.form.get('guests') as FormArray;
    const newGuestForm = this.createGuest({
      daiDien: false,
      firstName: ``,
      gender: 'Nữ',
      personType: 'Trẻ em'
    });

    linkGuestsArray.push(newGuestForm);
    this.refreshGuestList();
  }


  onNationalityChange(event: any) {
    if (event && event.value) {
      this.form.patchValue({
        guest: {
          nationalityId: event.value,

        }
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

        // ✅ Gán giá trị mặc định là 1 nếu tồn tại trong danh sách
        const defaultSource = this.dataMarketSource.find(ms => ms.id === 1);
        if (defaultSource) {
          this.form.get('marketSourceId')?.setValue(1);
        }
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
        // ✅ Gán giá trị mặc định là 1 nếu tồn tại trong danh sách
        const defaultGuestType = this.dataGuestType.find(ms => ms.id === 4);
        if (defaultGuestType) {
          this.form.get('guestTypeId')?.setValue(4);
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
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

        // Tìm quốc tịch mặc định có id = 88
        const defaultNationality = this.dataNationality.find(n => n.id === 88);
        if (defaultNationality) {
          // Gán giá trị mặc định vào form
          this.form.get('guest')?.get('nationalityId')?.setValue(88);

          // Gọi API lấy danh sách vùng theo quốc tịch
          this.reservationsService.getRegion(88).subscribe(
            (regionData: TblRegion[]) => {
              this.dataRegion = regionData.map(region => ({
                id: region.id,
                name: region.name,
              }));
            },
            (error) => {
              console.error('Lỗi khi lấy dữ liệu vùng miền:', error);
            }
          );
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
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

        // Gán giá trị mặc định là 888 nếu có trong danh sách
        const defaultBookingSource = this.dataBookingSource.find(n => n.id === 1);
        if (defaultBookingSource) {
          this.form.get('bookingSourceId')?.setValue(1);
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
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

        // Gán giá trị mặc định là 888 nếu có trong danh sách
        const defaultCompanies = this.dataCompanies.find(n => n.id === 1);
        if (defaultCompanies) {
          this.form.get('companyId')?.setValue(1);
        }
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu quốc tịch:', error);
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
        console.log("Phương thức thanh toán:", this.dataPayment);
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
        console.log("Danh sách thẻ tín dụng:", this.dataCredit);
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

        // ✅ Gán giá trị mặc định là 2 nếu có trong danh sách
        const defaultRateType = this.dataRateType.find(rt => rt.id === 2);
        if (defaultRateType) {
          this.form.get('rateTypeId')?.setValue(2);
        }
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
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
        console.log("Danh sách mệnh giá:", this.dataDiscount);
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  onPaymentTypeChanged(e: any) {
    console.log("Giá trị được chọn:", e.value); // Debug
    this.selectedPaymentType = e.value;

    if (this.selectedPaymentType === 9) { // Nếu chọn "Card" (có id = 9)
      console.log("Gọi loadCredit()...");
      this.loadCredit();
    } else {
      console.log("Không phải phương thức ID = 9, xóa dataCredit");
      this.dataCredit = [];
      this.selectedCreditCard = null;
    }
  }

  onDiscountChanged(event: any) {
    const selectedDiscount = this.dataDiscount.find(d => d.id === event.value);
    if (selectedDiscount) {
      this.discount = selectedDiscount.discount || 0;
      this.calculatePriceDiscount();
    }
  }

  calculatePriceDiscount() {
    const nights = this.form.get('nights')?.value || 1;
    this.priceDiscount = (this.cost * nights * this.discount) / 100;
  }
  onCreditCardSelected(e: any) {
    console.log("Thẻ tín dụng được chọn:", e.value); // Debug
    this.selectedCreditCard = e.value;
  }

  calculateNights(startDate: Date | null, endDate: Date | null): number {
    if (!startDate || !endDate) return 0; // Nếu một trong hai giá trị null, trả về 0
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

    // ✅ Nếu thay đổi ngày đến hoặc số đêm, cập nhật ngày đi
    if (changedField === 'arrivalDate' || changedField === 'nights') {
      newDepartureDate = moment(arrivalDate).add(nights, 'days').toDate();
      this.form.get('departureDate')!.setValue(newDepartureDate, { emitEvent: false });
    }

    // ✅ Nếu thay đổi ngày đi, cập nhật lại số đêm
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

      newNights = moment(departureDate).diff(moment(arrivalDate), 'days');
      this.form.get('nights')!.setValue(newNights, { emitEvent: false });
    }

    // ✅ Kiểm tra phòng trống nếu thay đổi ngày (arrivalDate, departureDate, nights)
    if (changedField === 'arrivalDate' || changedField === 'departureDate' || changedField === 'nights') {
      if (this.form.get('status')!.value === 2 && this.currentRoomInfo) {
        const previousDepartureDate = this.previousDepartureDate; // Ngày đi cũ
        const isCurrentRoomAvailable = await this.checkCurrentRoomAvailability(
          this.currentRoomInfo.id,
          previousDepartureDate!,
          departureDate
        );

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

      await this.getAvailableRooms(true);
      const isRoomStillAvailable = this.rooms.some(room => room.id === Number(selectedRoomId));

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

  updateRackRateData(arrivalDate: Date, departureDate: Date): void {
    console.log("🟡 rackRateData hiện tại:", this.rackRateData);

    // Chuẩn hoá departure và arrival (so sánh chính xác theo ngày)
    const momentArrival = moment(arrivalDate).startOf('day');
    const momentDeparture = moment(departureDate).startOf('day');

    // 1️⃣ Loại bỏ những nightDate >= departureDate mới
    this.rackRateData = this.rackRateData.filter(item => {
      const parsed = typeof item.nightDate === 'string'
        ? moment(item.nightDate, 'DD/MM/YYYY', true)
        : moment(item.nightDate);

      return parsed.isValid() && parsed.startOf('day').isBefore(momentDeparture);
    });

    // 2️⃣ Tìm maxNightDate sau khi đã xoá
    const maxNightDate = this.rackRateData.reduce((maxDate, item) => {
      let parsed: moment.Moment;

      if (typeof item.nightDate === 'string') {
        parsed = moment(item.nightDate, 'DD/MM/YYYY', true);
      } else if (typeof item.nightDate === 'number') {
        parsed = moment(item.nightDate);
      } else {
        return maxDate;
      }

      if (!parsed.isValid()) return maxDate;

      const nightDate = parsed.startOf('day').toDate();
      return nightDate > maxDate ? nightDate : maxDate;
    }, new Date(0));

    console.log("🟡 Ngày lớn nhất hiện có sau khi xoá:", maxNightDate);

    // 3️⃣ Lấy nightRate cuối cùng hoặc từ form
    const maxNightRate = this.rackRateData.length > 0
      ? this.rackRateData.find(item => {
        let parsed: moment.Moment;

        if (typeof item.nightDate === 'string') {
          parsed = moment(item.nightDate, 'DD/MM/YYYY', true);
        } else if (typeof item.nightDate === 'number') {
          parsed = moment(item.nightDate);
        } else {
          return false;
        }

        return parsed.isValid() && parsed.isSame(moment(maxNightDate), 'day');
      })?.nightRate || this.form.get('nightRate')?.value || 0
      : this.form.get('nightRate')?.value || 0;

    // 4️⃣ Thêm mới từ ngày max + 1 → departureDate (nếu > arrival)
    let currentDate = moment(maxNightDate).add(1, 'days');
    console.log("🟡 Ngày bắt đầu thêm mới:", currentDate.toDate());

    while (
      currentDate.isBefore(momentDeparture) &&
      currentDate.isAfter(momentArrival)
    ) {
      this.rackRateData.push({
        id: null,
        resid: this.form.get('resCode')?.value || null,
        roomId: this.form.get('roomId')?.value || null,
        roomNo: this.form.get('roomNo')?.value || null,
        status: 1,
        nightDate: currentDate.valueOf(), // timestamp
        nightRate: maxNightRate,
        arrivalTime: null,
        extraPersonQty: null,
        extraPersonPrice: null,
        extrasPerson: null,
        extraBedQty: null,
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
        rateTypeId: null,
      });

      currentDate = currentDate.add(1, 'days');
    }

    // Sắp xếp theo ngày
    this.rackRateData = this.rackRateData.sort((a, b) =>
      new Date(a.nightDate).getTime() - new Date(b.nightDate).getTime()
    );

    console.log("✅ rackRateData sau khi cập nhật:", this.rackRateData);
  }

  normalizeDate(date: string | Date): Date {
    const parsed = typeof date === 'string'
      ? moment(date, 'DD/MM/YYYY', true)
      : moment(date);

    return parsed.isValid() ? parsed.startOf('day').toDate() : new Date(0);
  }
  get linkGuestsArray(): FormArray {
    return this.form.get('linkGuests') as FormArray;
  }


  async checkCurrentRoomAvailability(roomId: number, previousDepartureDate: Date, newDepartureDate: Date): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.reservationsService.getRoomsAvailable(previousDepartureDate, newDepartureDate).subscribe(
        (rooms: TblRooms[]) => {
          const isAvailable = rooms.some(room => room.id === roomId);
          console.log("giá trị của ngày đến", previousDepartureDate);
          console.log("giá trị của ngày đi", newDepartureDate);
          console.log("giá trị của phòng hiện tại", roomId);
          console.log("Danh sách phòng trống 1:", rooms);
          console.log("Phòng hiện tại có còn trống không:", isAvailable);
          resolve(isAvailable);
        },
        (error) => {
          console.error('Lỗi khi kiểm tra phòng hiện tại:', error);
          reject(false);
        }
      );
    });
  }
  restorePreviousValues() {
    if (this.form.get('arrivalDate')!.value !== this.previousArrivalDate) {
      this.form.get('arrivalDate')!.setValue(this.previousArrivalDate, { emitEvent: false });
    }
    if (this.form.get('departureDate')!.value !== this.previousDepartureDate) {
      this.form.get('departureDate')!.setValue(this.previousDepartureDate, { emitEvent: false });
    }
    if (this.form.get('nights')!.value !== this.previousNights) {
      this.form.get('nights')!.setValue(this.previousNights, { emitEvent: false });
    }
    if (this.form.get('roomId')!.value !== this.previousRoomId) {
      this.form.get('roomId')!.setValue(this.previousRoomId, { emitEvent: false });
    }
  }

  onRowPrepared(e: any) {
    if (e.rowType === 'data' && this.currentRoomInfo && e.data.id === this.currentRoomInfo.id) {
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
        arrivalDate = params['arrivalDate'] ? new Date(params['arrivalDate']) : null;
        departureDate = params['departureDate'] ? new Date(params['departureDate']) : null;
      }
      const previousDepartureDate = this.previousDepartureDate;
      console.log("giá trị của previousDepartureDate:", previousDepartureDate);
      console.log("Ngày đến:", arrivalDate);
      console.log("Ngày đi:", departureDate);

      if (!arrivalDate || !departureDate) {
        console.warn('⚠️ Chưa chọn đủ ngày đến và ngày đi.');
        resolve();
        return;
      }

      this.reservationsService.getRoomsAvailable(arrivalDate, departureDate).subscribe(
        (data: TblRooms[]) => {
          console.log("Danh sách phòng trống 2:", data);

          let availableRooms = data.map(room => ({
            ...room,
            status: 'Còn trống'
          }));
          if (this.isUpdate && this.currentRoomInfo) {
            const exists = availableRooms.some(r => r.id === this.currentRoomInfo.id);
            if (!exists) {
              availableRooms.unshift({
                ...this.currentRoomInfo,
                status: 'Đang được chọn'
              });
            }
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
    if (event.name === "opened") {
      this.isRoomDropdownOpened = event.value;
    }
  }

  onGridRoomSelected(event: any) {
    if (event.selectedRowsData.length > 0) {
      const selectedRoom = event.selectedRowsData[0]; // Lấy phòng được chọn
      this.selectedRoomId = selectedRoom.roomNo; // Gán giá trị vào dropdown
      console.log("1", selectedRoom.roomNo);
      this.form.get('roomId')!.setValue(selectedRoom.roomNo); // Cập nhật vào formControlName
      this.isRoomDropdownOpened = false; // Đóng dropdown sau khi chọn
    }
  }
  handleFormChange(changedField: string) {
    console.log("🚀 handleFormChange được gọi với:", changedField);
    console.log("💡 Giá trị hiện tại của rateTypeId:", this.rateTypeId);
    this.updateDates(changedField);
    if (changedField === 'arrivalDate' || changedField === 'departureDate' || changedField === 'nights' || changedField === 'dates') {
      this.getAvailableRooms(true);
    }

    // 👉 Chỉ gọi lại khi rateTypeId hoặc roomId thay đổi
    if ((changedField === 'rateTypeId' || changedField === 'roomId') && this.rateTypeId !== undefined) {
      console.log("✅ Gọi onRateTypeChange với giá trị:", this.rateTypeId);

      // Bỏ qua skipRateTypeChange khi roomId thay đổi
      if (changedField === 'roomId') {
        this.skipRateTypeChange = false; // Đặt skipRateTypeChange = false khi roomId thay đổi
      }

      this.onRateTypeChange({ value: this.rateTypeId });
    } else if (this.rateTypeId === undefined) {
      console.warn("⚠️ rateTypeId vẫn bị undefined, kiểm tra lại!");
    }
  }

  onRateTypeChange(event: any): void {
    console.log("🔥 Hàm onRateTypeChange đã được gọi với value:", event.value);
    this.rateTypeId = event.value;

    // 👉 Nếu skipFlag bật thì bỏ qua (tránh gọi khi patchValue)
    if (this.skipRateTypeChange) {
      console.log("⛔ skipRateTypeChange đang bật, không xử lý");
      return;
    }

    const roomId = this.form.get('roomId')?.value;
    const arrivalDate = this.form.get('arrivalDate')?.value;

    // ✅ Nếu đang update và chọn lại đúng phòng ban đầu thì giữ nightRate cũ
    if (this.isUpdate && roomId === this.currentRoomInfo?.id) {
      console.log("🛑 isUpdate === true & phòng không đổi ➝ giữ nightRate gốc:", this.currentRoomInfo.nightRate);
      this.cost = this.currentRoomInfo.nightRate;
      this.form.get('nightRate')?.setValue(this.currentRoomInfo.nightRate); // Gán lại đúng giá gốc
      return;
    }

    // 👉 Nếu phòng đã đổi hoặc không phải update ➝ gọi API lấy giá mới
    if (roomId && arrivalDate && this.rateTypeId) {
      const formattedDate = this.formatDate(arrivalDate);

      this.reservationsService.getRoomDetails(roomId, formattedDate, this.rateTypeId).subscribe(
        (data) => {
          console.log("📌 Dữ liệu giá phòng nhận được:", data);
          if (data.length > 0) {
            this.cost = data[0].cost;
            this.code = data[0].code;
            this.form.get('nightRate')?.setValue(this.cost);
            console.log("✅ nightRate mới:", this.cost, "| Mã tiền tệ:", this.code);
          } else {
            this.cost = 0;
            this.code = 'VND';
            this.form.get('nightRate')?.setValue(0);
            console.warn("⚠️ Không tìm thấy giá phù hợp, nightRate đặt lại = 0");
          }
          this.updateRackRateDatas();
        },
        (error) => {
          console.error("❌ Lỗi khi lấy dữ liệu giá:", error);
        }
      );
    }
  }

  updateRackRateDatas() {
    const arrivalDate = this.form.get('arrivalDate')?.value;
    const departureDate = this.form.get('departureDate')?.value;
    const roomId = this.form.get('roomId')?.value;
    if (arrivalDate && departureDate) {
      const startDate = new Date(arrivalDate);
      const endDate = new Date(departureDate);
      endDate.setDate(endDate.getDate() - 1);

      let currentDate = new Date(startDate);
      const existingData = this.rackRateData?.length > 0 ? [...this.rackRateData] : [];
      this.rackRateData = [];

      while (currentDate <= endDate) {
        const dateString = this.formatDateToSlash(currentDate);
        const existingRow = existingData.find(row => row.nightDate === dateString);

        this.rackRateData.push({
          id: existingRow?.id ?? null,
          nightDate: dateString,
          roomId: roomId,
          roomNo: roomId,
          nightRate: existingRow?.nightRate ?? this.cost,
          extraBed: existingRow?.extraBed ?? 0,
          extraPerson: existingRow?.extraPerson ?? 0,
          paid: existingRow?.paid ?? 0,
          remaining: existingRow?.remaining ?? 0,
          notes: existingRow?.notes ?? ''
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }
      console.log("✅ rackRateData sau khi cập nhật:", this.rackRateData);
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
    console.log('this.cost:', cost); // Kiểm tra giá trị của cost

    const updatedData = this.rackRateData.length > 0 ? this.rackRateData : this.cost;
    console.log('Updated Data:', updatedData); // Kiểm tra giá trị của updatedData
    if (!arrivalDate || !departureDate || !roomId) {
      console.error('Thiếu dữ liệu để mở chi tiết giá phòng!');
      return;
    }

    console.log('Dữ liệu truyền đi:', { arrivalDate, departureDate, roomId, cost, code, noAdults, updatedData });
    // Gọi dialog với dữ liệu
    this.showRackRateDialog = true;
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
    this.showRackRateDialog = false;
  }
  refreshGrid() {
    if (this.grid) {
      this.grid.instance.refresh();
    }
  }

  /**
   * Đồng bộ linkGuests từ guests
   * 
   * Loại bỏ linkGuests hiện tại và tạo mới dựa trên dữ liệu của guests
   * 
   * @returns {void}
   */
  syncLinkGuestsFromGuests() {
    const guests = this.form.get('guests')?.value || [];
    const oldLinkGuests = this.form.get('linkGuests')?.value || [];
    const linkGuestsFormArray = this.fb.array<FormGroup>([]);
    guests.forEach((guest: any) => {
      const existing = oldLinkGuests.find((lg: any) => lg.guestId === guest.guestId);
      console.log('oldLinkGuests:', oldLinkGuests);
      console.log('guest:', guest);
      console.log('existing:', existing);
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
        visaFromDate: [guest?.visaFromDate || existing?.visaFromDate || null],
        visaToDate: [guest?.visaToDate || existing?.visaToDate || null],
        extraBed: [guest?.extraBed || existing?.extraBed || 0],
        extraPersonQty: [guest?.extraPersonQty || existing?.extraPersonQty || 0],
        extraPersonPrice: [guest?.extraPersonPrice || existing?.extraPersonPrice || 0],
        visaTypeId: [guest?.visaTypeId || existing?.visaTypeId || null],
        purposeOfEntryId: [guest?.purposeOfEntryId || existing?.purposeOfEntryId || null],
      });

      linkGuestsFormArray.push(linkGuestGroup);
    });

    this.form.setControl('linkGuests', linkGuestsFormArray);
  }

  // Thêm các phương thức xử lý nút
  onCapNhat(): void {
    if (!this.form.valid) {
      console.error('Form không hợp lệ, vui lòng kiểm tra lại dữ liệu.');
      return;
    }
    this.syncLinkGuestsFromGuests();
    const formData = this.form.value;
    const formatDateToCustomFormat = (dateInput: string | Date): string => {
      const date = new Date(dateInput);
      date.setHours(0, 0, 0);
      const day = String(date.getDate()).padStart(2, '0');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = monthNames[date.getMonth()];
      const year = String(date.getFullYear()).slice(-2);
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    };

    let guestId = formData.guest?.id || undefined;
    const formattedArrivalDate = formatDateToCustomFormat(new Date(formData.arrivalDate));
    const formattedDepartureDate = formatDateToCustomFormat(new Date(formData.departureDate));

    const reservationRequest = {
      id: formData.id || undefined,
      resCode: formData.resCode,
      guestId: guestId,
      guestTypeId: formData.guestTypeId,
      groupId: formData.groupId,
      roomId: formData.roomId,
      roomNo: formData.roomId,
      status: formData.status,
      fromDate: formData.fromDate,
      toDate: formData.toDate,
      arrivalDate: formattedArrivalDate,
      departureDate: formattedDepartureDate,
      arrivalTime: formData.arrivalTime,
      departureTime: formData.departureTime,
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
      totalRate: formData.totalRate,
      currencyId: formData.currencyId,
      discountId: formData.discountId,
      discount: formData.discount,
      tax: formData.tax,
      note: formData.note,
      companyId: formData.companyId,
      marketSourceId: formData.marketSourceId,
      bookingSourceId: formData.bookingSourceId,
      confirmNum: formData.confirmNum,
      earlyCheckIn: formData.earlyCheckIn,
      lateCheckout: formData.lateCheckout,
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
      birthday: guest?.birthday || '',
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
    console.log('guestRequest:', guestRequest);
    const guestDaiDien = this.form.get('guests')?.value.find((guest: any) => guest.daiDien === true);
    const guestid = guestDaiDien ? guestDaiDien.guestId : null;
    const linkGuestRequest = formData.linkGuests;
    console.log('linkGuestRequest:', linkGuestRequest);
    console.log('isUpdate:', this.isUpdate);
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
      guestRequest,
      linkGuestRequest,
      rackRateRequest
    };
    console.log('arrivalDate được gửi:', reservationRequest.arrivalDate);
    console.log('firstName', guestRequest.firstName);
    console.log('reservationRequest:', reservationRequest);
    // Gọi API tạo hoặc cập nhật reservation

    this.reservationsService
      .createOrUpdateReservation(addReservationRequest, this.isUpdate)
      .subscribe(
        (response: any) => {
          console.log('Lưu thông tin thành công:', response);

          // Phát sự kiện thành công
          this.bookingSuccess.emit({
            start: formData.arrivalDate,
            end: formData.departureDate,
            id: response.resCode,
            text: response.resCode,
            resource: formData.roomId,
          });

          // Hiển thị thông báo thành công
          Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: 'Thông tin đặt phòng đã được lưu.',
            timer: 2000,
            showConfirmButton: false
          });

          // Chuyển hướng sau khi lưu
          this.router.navigate(['/dashboard']);
        },
        (error: any) => {
          console.error('Lỗi khi lưu thông tin:', error);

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
    console.log('📌 Dữ liệu rack rate nhận từ con:', updatedData);
    this.rackRateData = updatedData; // Cập nhật dữ liệu
  }

  onCostUpdated(newCost: number) {
    console.log('📌 Giá mới cập nhật từ con:', newCost);
    this.cost = newCost; // Cập nhật cost
  }
  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }


}
