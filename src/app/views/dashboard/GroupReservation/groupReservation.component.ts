import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { EventEmitter, Output } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
<<<<<<< HEAD
=======
import { DepositModalComponent } from '../SmallField/deposit-modal/deposit-modal.component';
>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d

import { ChangeDetectorRef } from '@angular/core';
import { ReservationsService } from '../../../_services/reservations.service';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblGuestType } from '../../../model/TblGuestType';
import { TblBorderGate } from '../../../model/TblBorderGate';
import { ActivatedRoute } from '@angular/router';
import { TblNationality } from '../../../model/TblNationality';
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
<<<<<<< HEAD
=======

>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d
import { HorizontalAlignment } from 'devextreme/common';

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
<<<<<<< HEAD
=======
  selectedGuestIndex: number | null = null;
  selectedRowKeys: number[] = [];
  isFindCustomerModalOpen = false;
  isPopupVisible = false;
  showRackRateDialog = false;
  showDepositDialog = false;
  isSelectRoomDialogVisible = false;
  selectedGuest: any = null;
  selectedRoom: number | null = null;
  selectedRoomId: number | null = null;
  isRoomDropdownOpened = false;
>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d
  isReadOnly = true;
  isUpdate = false;
  currentRoomInfo: any;

  selectMoneyType = [
    { id: 0, name: 'VNĐ' },
    { id: 1, name: 'Dollar' },
  ];
  selectedPaymentType: any;
  selectedCreditCard: any;
  previousDepartureDate: Date | null = null; // Lưu ngày đi trước đó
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
  dataDiscount: {
    id: number | undefined;
    name: string | undefined;
    discount: number | undefined;
  }[] = [];
  dataSource: any[] = [
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ];
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private reservationsService: ReservationsService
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
      quocTichInput: [''],
      quocTichSelect: ['VN'],
      mienThiThuc: [false],
      ngayNhapCanh: [''],
      quaCuaKhau: [''],
      phieuXNC: [''],
      hanTamTru: [''],
      thiTruong: ['chau_a'],
      noiBanPhong: [''],
      mail: [''],
      ghiChu: [''],
      theTT: [''],
      loaiKhach: [''],
      arrivalDate: [],
      departureDate: [],
      nights: [''],
      roomId: [],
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
        identifyNo: [''],
      }),
      guests: this.fb.array([
        // Người đại diện mặc định
      ]),

      noAdults: [1], // Mặc định 1 người lớn
      noChildren: [0], // Mặc định 0 trẻ em
      fromDate: [null],
      toDate: [null],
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
      discount: [null],
      tax: [null],
      note: [''],
      companyId: [null],
      marketSourceId: [null],
      bookingSourceId: [null],
      confirmNum: [null],
      earlyCheckIn: ['1'],
      lateCheckout: ['1'],
      isBreakfast: [''],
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
    this.loadMarketSources();
    this.loadGuestType();
    this.loadBorderGate();
    this.loadNationality();
    this.loadPaymentOption();
    this.loadRateType();
    this.loadDiscount();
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

  removeSpecialCharacters(event: any, fieldName: string): void {
    const input = event.event.target as HTMLInputElement;
    // Chỉ cho phép chữ cái (bao gồm tiếng Việt), số và khoảng trắng
    input.value = input.value.replace(/[^a-zA-Z0-9\s\u00C0-\u1EF9]/g, '');
    this.form.get(fieldName)?.setValue(input.value); // Cập nhật giá trị vào form
  }

  getArrivalDate = (rowData: any): string | null => {
    const linkGuestsArray = this.form.get('linkGuests')?.value || [];
    const linkGuest = linkGuestsArray.find(
      (link: any) => link.guestId === rowData.guestId
    );
    if (linkGuest && linkGuest.arrivalDate) {
      const date = new Date(linkGuest.arrivalDate);
      return `${date.getDate().toString().padStart(2, '0')}/${(
        date.getMonth() + 1
      )
        .toString()
        .padStart(2, '0')}/${date.getFullYear()}`;
    }
    return null;
  };

  getDepartureDate = (rowData: any): string | null => {
    const linkGuestsArray = this.form.get('linkGuests')?.value || [];
    const linkGuest = linkGuestsArray.find(
      (link: any) => link.guestId === rowData.guestId
    );
    if (linkGuest && linkGuest.departureDate) {
      const date = new Date(linkGuest.departureDate);
      return `${date.getDate().toString().padStart(2, '0')}/${(
        date.getMonth() + 1
      )
        .toString()
        .padStart(2, '0')}/${date.getFullYear()}`;
    }
    return null;
  };
  // Mở modal chỉnh sửa

  // Thêm người lớn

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
        console.log('Danh sách thẻ tín dụng:', this.dataCredit);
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
        console.log('Danh sách mệnh giá:', this.dataCredit);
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
        console.log('Danh sách mệnh giá:', this.dataDiscount);
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  onPaymentTypeChanged(e: any) {
    console.log('Giá trị được chọn:', e.value); // Debug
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
    if (!startDate || !endDate) return 0; // Nếu một trong hai giá trị null, trả về 0
    const diffTime = endDate.getTime() - startDate.getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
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
      console.log('giá trị của previousDepartureDate:', previousDepartureDate);
      console.log('Ngày đến:', arrivalDate);
      console.log('Ngày đi:', departureDate);

      if (!arrivalDate || !departureDate) {
        console.warn('⚠️ Chưa chọn đủ ngày đến và ngày đi.');
        resolve();
        return;
      }

      this.reservationsService
        .getRoomsAvailable(arrivalDate, departureDate)
        .subscribe(
          (data: TblRooms[]) => {
            console.log('Danh sách phòng trống:', data);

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

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  refreshGrid() {
    if (this.grid) {
      this.grid.instance.refresh();
    }
  }
<<<<<<< HEAD
=======

  syncLinkGuestsFromGuests() {
    const guests = this.form.get('guests')?.value || [];
    const linkGuestsFormArray = this.fb.array<FormGroup>([]);

    guests.forEach((guest: any) => {
      const linkGuestGroup = this.fb.group({
        id: [guest?.id || Date.now()],
        guestId: [guest?.guestId || guest?.id || null],
        resId: [this.form.value.id],
        fromDate: [this.form.value.fromDate],
        toDate: [this.form.value.toDate],
        arrivalDate: [this.form.value.arrivalDate],
        departureDate: [this.form.value.departureDate],
        nights: [this.form.value.nights],
        visaNo: [guest?.visaNo || ''],
        visaFromDate: [guest?.visaFromDate || null],
        visaToDate: [guest?.visaToDate || null],
        extraBed: [guest?.extraBed || 0],
        extraPersonQty: [guest?.extraPersonQty || 0],
        extraPersonPrice: [guest?.extraPersonPrice || 0],
        visaTypeId: [guest?.visaTypeId || null],
        purposeOfEntryId: [guest?.purposeOfEntryId || null],
      });

      linkGuestsFormArray.push(linkGuestGroup);
    });

    this.form.setControl('linkGuests', linkGuestsFormArray);
  }

  // Thêm các phương thức xử lý nút
  onCapNhat(): void {
    // Kiểm tra xem form có hợp lệ hay không
    if (!this.form.valid) {
      console.error('Form không hợp lệ, vui lòng kiểm tra lại dữ liệu.');
      return;
    }
    this.syncLinkGuestsFromGuests();
    // Chuẩn bị dữ liệu từ form để gửi API
    const formData = this.form.value;

    const formatDateToCustomFormat = (dateString: string): string => {
      const date = new Date(dateString);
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
      const year = String(date.getFullYear()).slice(-2); // Lấy 2 chữ số cuối
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    };
    let guestId = formData.guest?.id || undefined;
    let newGuestRequest: any = null;

    const formattedArrivalDate = formatDateToCustomFormat(formData.arrivalDate);
    const formattedDepartureDate = formatDateToCustomFormat(
      formData.departureDate
    );
    const reservationRequest = {
      id: formData.id || undefined,
      resCode: formData.resCode,
      guestId: guestId,
      guestTypeId: formData.guestTypeId,
      groupId: formData.groupId,
      roomId: formData.roomId,
      roomNo: formData.roomNo,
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
    };

    console.log('formData.guest:', formData.guest);
    console.log('formData.linkGuests:', formData.linkGuests);

    // Tìm khách đại diện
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
    const guestDaiDien = this.form
      .get('guests')
      ?.value.find((guest: any) => guest.daiDien === true);
    const guestid = guestDaiDien ? guestDaiDien.guestId : null;
    const linkGuestRequest = formData.linkGuests;
    console.log('linkGuestRequest:', linkGuestRequest);
    console.log('isUpdate:', this.isUpdate);
    // Chuyển đổi rackRateData sang rackRateRequest
    const rackRateRequest = (this.rackRateData || []).map((rate: any) => ({
      id: rate.id || undefined,
      resid: rate.resid || formData.resCode,
      roomId: rate.roomId || formData.roomId,
      roomNo: rate.roomNo || formData.roomNo,
      status: rate.status || 1,
      nightDate: rate.nightDate || formData.arrivalDate,
      arrivalTime: rate.arrivalTime || 14, // Giả định check-in lúc 14h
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
      rackRateRequest,
    };
    console.log('arrivalDate được gửi:', reservationRequest.arrivalDate);
    console.log('firstName', guestRequest.firstName);
    // Gọi API
    this.reservationsService
      .createOrUpdateReservation(addReservationRequest, this.isUpdate)
      .subscribe(
        (response: any) => {
          console.log('Lưu thông tin thành công:', response);

          // Phát sự kiện thành công kèm thông tin sự kiện
          this.bookingSuccess.emit({
            start: formData.arrivalDate,
            end: formData.departureDate,
            id: response.resCode,
            text: response.resCode,
            resource: formData.roomId,
          });

          this.router.navigate(['/dashboard']);
        },
        (error: any) => {
          console.error('Lỗi khi lưu thông tin:', error);

          // Log thêm chi tiết lỗi nếu có
          if (error.status) {
            console.error(`Status code: ${error.status}`);
          }
          if (error.error) {
            console.error(`Lỗi từ server: ${JSON.stringify(error.error)}`);
          }
          if (error.message) {
            console.error(`Thông báo lỗi: ${error.message}`);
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
  // Mở dialog Select Room
  openSelectRoomDialog() {
    this.isOpenSelectRoom = true;
  }

  // Đóng dialog Select Room
  closeSelectRoomDialog() {
    this.isOpenSelectRoom = false;
  }
>>>>>>> faf244ea329445148adbd4837be1a49fe87f299d
}
