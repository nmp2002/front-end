import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { EventEmitter, Output } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { DepositModalComponent } from '../reservation/deposit-modal/deposit-modal.component';
import { DialogComponent } from './dialog/dialog.component';
import { DxListComponent } from 'devextreme-angular';
import { ChangeDetectorRef } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { TblCity } from '../../../model/tblCity';
import { TblReservations } from '../../../model/TblReservations';
import { FieldService } from '../../../_services/field.service';
import { ReservationsService } from '../../../_services/reservations.service';
import { TblLinkGuests } from '../../../model/tblLinkGuests';
import { TblMarketSource } from '../../../model/TblMarketSource';
import { TblGuestType } from '../../../model/TblGuestType';
import { TblBorderGate } from '../../../model/TblBorderGate';
@Component({
  selector: 'app-booking-modal',
  templateUrl: './booking-modal.component.html',
  styleUrls: ['./booking-modal.component.scss'],
})
export class BookingModalComponent implements OnInit {
  @Output() bookingSuccess = new EventEmitter<any>();
  form: FormGroup;
  tblReservations: TblReservations[];
  tblCity: TblCity[];
  danhSachSoThich: any[] = [{ phanLoai: '', mieuTa: '' }];
  danhSachDichVu: any[] = [
    {
      tenDichVu: '',
      ngay: '',
      tuGio: '',
      denGio: '',
      gia: '',
      tienTe: '',
      ghiChu: '',
    },
  ];
  danhSachDanToc: string[] = ['Kinh', 'Tày', 'Thái', 'Mường']; // Có thể thêm nhiều dân tộc khác
  danhSachTonGiao: string[] = ['Phật giáo', 'Thiên chúa giáo', 'Hồi giáo']; // Thêm các tôn giáo khác
  danToc: string = '';
  tonGiao: string = '';
  ghiChuKhach: string = '';
  yeuCauDacBiet: string = '';
  noAdults: number = 0;
  noChildren: number = 0;
  dataMarketSource: { id: number | undefined; name: string | undefined }[] = [];
  dataGuestType: { id: number | undefined; name: string | undefined }[] = [];
  dataBorderGate:{ id: number | undefined; name: string | undefined }[] = [];
  dataCuaKhau = ['Cửa khẩu A', 'Cửa khẩu B', 'Cửa khẩu C'];
  dataXNC = ['Số 1', 'Số 2', 'Số 3'];
  dataTamTru = ['1 tháng', '3 tháng', '6 tháng'];
  dataBanPhong = ['Trực tuyến', 'Đại lý', 'Khách sạn'];
  dataLoaiKhach = ['Khách lẻ', 'Khách đoàn'];
  dataCongTy = ['Công ty A', 'Công ty B'];
  dataDoan = ['Đoàn A', 'Đoàn B'];
  nguoiTao = ['Lễ tân', 'Người kinh doanh'];
  dataThiTruong: { id: number | undefined; name: string | undefined }[] = [];
  isUpdate = false;
  pageable: any;
  isLast = false;
  activePage = 4;
  page = 0;
  count = 0;
  totalPages = 0;
  pageSize = 3;
  pageSizes = [3, 6, 9];
  fieldName: '';
  provinceName: '';
  districtName: '';
  wardName: '';
  status = '';
  fields: any[] = [];
  eventId: string;
  roomId: number;
  selectedProvinceName: string | undefined;
  selectedProvinceId: number | null | undefined;
  selectedReservation: TblReservations | null = null;
  selectedVN = ['Việt Nam', 'Việt Kiều'];
  paymentType: string = 'cash';
  priceType: string = 'gia-cong-bo';
  price: number = 0;
  currency: string = 'vnd';
  discount: string = 'none';
  priceRoom: number = 3900000;
  deposit: number = 0;
  paid: number = 0;
  balance: number = 3900000;
  showRackRateDialog = false;
  danhSachKhach: any[] = [];
  isDropdownVisible = false;
  isCompanyModalVisible = false;
  selectedKhachIndex: number | null = null; // Lưu chỉ số của khách đang được chọn
  @ViewChild(DxListComponent, { static: false }) list: DxListComponent;
  fruits = ['Apples', 'Oranges', 'Lemons', 'Pears', 'Pineapples'];
  dataSource = this.fruits;
  selectedFruit = '';
  isDropDownBoxOpened = false;
  formData = {
    address: '',
    job: '',
    phone: '',
    mail: '',
    ghiChuDoan: '',
    ghiChu: '',
    nguoiTao: '',
    nguoiDat: '',
  };
  checkin: boolean = false;
  confirmed: boolean = false;
  earlyCheckin: boolean = false;
  lateCheckout: boolean = false;
  printRoomPrice: boolean = false;
  isFindCustomerModalOpen = false;
  constructor(
    private fb: FormBuilder,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    public dialogRef: MatDialogRef<BookingModalComponent>,
    private fieldService: FieldService,
    private reservationsService: ReservationsService,

  ) {

    // Khởi tạo form ở đây
    this.form = this.fb.group({
      // Các trường đã có
      resCode: [''],
      firstName: [''],
      guestId: [''],
      roomNo: ['1'],
      status: ['1'],
      gender: [''],
      tenVN: [false],
      cmnd: [''],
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
      address: [''],
      job: [''],
      phone: [''],
      mail: [''],
      ghiChu: [''],
      theTT: [''],
      loaiKhach: [''],
      arrivalDate: [],
      departureDate: [],

      nights: [''],
      roomId: [],
      noBreakfast: [''],
      // Các trường bổ sung
      id: [null],
      guest: this.fb.group({
        id: [null],
        firstName: [''],
        lastName: [''],
        gender: [''],
        phone: [''],
        mail: [''],
        nationalityId: [''],
        birthday: [''],
        address: [''],
        visaNo: [''],
        note: [''],
      }),
      linkGuests: this.fb.array([this.createGuest({ daiDien: true })]), // Sử dụng FormArray cho danh sách khách
      fromDate: [null],
      toDate: [null],
      arrivalTime: [''],
      departureTime: [''],
      noAdults: [null],
      noChildren: [null],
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
  selectedArrivalDate!: Date;
selectedDepartureDate!: Date;
selectedRoomId!: number;


  ngOnInit(): void {
    this.loadMarketSources();
    this.loadGuestType();
    this.loadBorderGate();
    this.loadReservations();
      // Khởi tạo dữ liệu khách ban đầu
  const linkGuestsArray = this.form.get('linkGuests') as FormArray;
  this.noAdults = linkGuestsArray.controls.filter(
    (khach: AbstractControl) => {
      const formGroup = khach as FormGroup; // Ép kiểu AbstractControl thành FormGroup
      return formGroup.get('loaiKhach')?.value === 'Người lớn';
    }
  ).length;

  this.noChildren = linkGuestsArray.controls.filter(
    (khach: AbstractControl) => {
      const formGroup = khach as FormGroup; // Ép kiểu AbstractControl thành FormGroup
      return formGroup.get('loaiKhach')?.value === 'Trẻ em';
    }
  ).length;


  // Cập nhật lại danhSachKhach từ FormArray
  this.danhSachKhach = linkGuestsArray.value;

  // Kiểm tra dữ liệu đã được khởi tạo đúng
  console.log('Danh sách khách khởi tạo:', this.danhSachKhach);
    // Sau khi load xong reservations, set giá trị cho form

    this.fieldService.getCities().subscribe(
      (cities: TblCity[]) => {
        this.dataThiTruong = cities
          .map((city) => ({
            id: city.provinceid,
            name: city.provinceName,
          }))
          .filter((city) => city.name !== undefined && city.id !== undefined);
      },

      (error) => {
        console.error('Lỗi khi lấy dữ liệu thành phố:', error);
      }
    );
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

  loadBorderGate(): void {
    this.reservationsService.getBorderGate().subscribe(
      (data: TblBorderGate[]) => {
        this.dataBorderGate= data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
      }));

      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }


  loadReservations(): void {
    console.log(`Current room Id: ${this.roomId}`);
    this.reservationsService.getReservationByRoomId(this.roomId).subscribe(
      (data: TblReservations[]) => {
        this.tblReservations = data;

        // Tìm reservation có ID trùng với this.eventId
        this.selectedReservation =
          this.tblReservations.find((res) => res.id === +this.eventId) || null;
        this.form.patchValue({
          resCode: this.selectedReservation?.resCode || '',
          arrivalDate: this.selectedReservation?.arrivalDate || null,
          departureDate: this.selectedReservation?.departureDate || null,
          nights: this.selectedReservation?.nights || null,
        });

        if (this.selectedReservation) {
          console.log('Selected Reservation:', this.selectedReservation);
        } else {
          console.log('No matching reservation found.');
        }
      },
      (error) => {
        console.error('Error fetching reservations:', error);
      }
    );
  }
  createGuest(data: any = {}): FormGroup {
  return this.fb.group({
    id: [null],
    firstName: [''],
    lastName: [''],
    gender: [''],
    phone: [''],
    mail: [''],
    nationalityId: [''],
    birthday: [''],
    address: [''],
    visaNo: [''],
    note: [data.note || ''],
    daiDien: [data.daiDien || false], // Đại diện
    loaiKhach: [data.loaiKhach || 'Người lớn'], // Người lớn hoặc trẻ em
  });
}

  // Thêm các phương thức xử lý nút

  onInDangKy(): void {
    // Xử lý logic in đăng ký
    console.log('In đăng ký:', this.form.value);
  }

  onThoat(): void {
    // Xử lý logic thoát
    console.log('Đóng modal');
  }

  // Thêm một dòng sở thích
  themSoThich() {
    this.danhSachSoThich.push({ phanLoai: '', mieuTa: '' });
  }

  // Xóa dòng sở thích
  xoaSoThich(index: number) {
    this.danhSachSoThich.splice(index, 1);
  }

  // Thêm một dòng dịch vụ kèm theo
  themDichVu() {
    this.danhSachDichVu.push({
      tenDichVu: '',
      ngay: '',
      tuGio: '',
      denGio: '',
      gia: '',
      tienTe: '',
      ghiChu: '',
    });
  }

  changeDropDownBoxValue(args: { addedItems: string[] }) {
    this.selectedFruit = args.addedItems[0];
    this.isDropDownBoxOpened = false;
  }
  addItem() {
    this.dataSource.push(this.selectedFruit);
    this.selectedFruit = '';
    this.list.instance.reload();
  }
  onItemDeleting(e: { cancel: boolean }) {
    if (this.dataSource.length === 1) {
      e.cancel = true;
    }
  }


  validateName(event: any, fieldName: string) {
    const control = this.form.get(fieldName);
    const value = event.event?.target?.value;
    const invalidCharacters = /[^a-zA-Z\s]/.test(value);
    if (control) {
      if (invalidCharacters) {
        control.setErrors({ invalidCharacters: true });
      } else {
        control.setErrors(null);
      }
    }
  }

  updateGuestCount() {
    this.noAdults = this.form.value.linkGuests.filter(
      (khach: any) => khach.loaiKhach === 'Người lớn'
    ).length;
    this.noChildren = this.form.value.linkGuests.filter(
      (khach: any) => khach.loaiKhach === 'Trẻ em'
    ).length;

    console.log('Số trẻ em:', this.noChildren);
    console.log('Số người lớn:', this.noAdults);

    this.cdr.detectChanges();
  }


  // Hàm thêm khách
themKhach(loaiKhach: string) {
  const khachMoi = {
    loaiKhach: loaiKhach === 'Người lớn' ? 'Người lớn' : 'Trẻ em',
    gender: '',
    hoTen: '',
    quocTich: '',
    cmnd: '',
    birthday: '',
    visa: '',
    daiDien: false, // Đặt là false cho khách thêm vào
  };

  console.log('Khách mới:', khachMoi);

  // Thêm khách vào FormArray (linkGuests)
  const linkGuestsArray = this.form.get('linkGuests') as FormArray;
  linkGuestsArray.push(this.fb.group(khachMoi));

  // Cập nhật lại danhSachKhach (dữ liệu cho dx-data-grid)
  this.danhSachKhach = linkGuestsArray.value;

  console.log('Danh sách khách sau khi thêm:', this.danhSachKhach);

  // Cập nhật lại số lượng khách
  this.updateGuestCount();
}


  xoaKhach(index: number) {
    if (confirm('Bạn có chắc chắn muốn xóa khách này không?')) {
      this.danhSachKhach.splice(index, 1); // Xóa khách tại vị trí được chỉ định
      this.updateGuestCount(); // Cập nhật số lượng khách
    }
  }

  onIconClick() {
    // Logic khi icon được click. Ví dụ: mở dropdown hoặc thực hiện hành động nào đó
    console.log('Icon clicked!');
  }

  // Hàm mở modal
  openFindCustomerModal(): void {
    this.isFindCustomerModalOpen = true; // Mở modal
  }

  // Hàm đóng modal
  closeFindCustomerModal(): void {
    this.isFindCustomerModalOpen = false; // Đóng modal
  }

  openDepositModal() {
    const dialogRef = this.dialog.open(DepositModalComponent, {
      width: '600px',
      disableClose: true, // Để không đóng modal khi click ra ngoài
    });

    dialogRef.afterClosed().subscribe((result) => {
      console.log('Deposit modal was closed', result);
      // Logic khi modal đóng, bạn có thể nhận kết quả từ modal nếu cần
    });
  }


  toggleDropdown() {
    this.isDropdownVisible = !this.isDropdownVisible;
  }


  openDialog(): void {
    const dialogRef = this.dialog.open(DialogComponent, {
      width: '600px',
      height: '400px',
      disableClose: false,
      panelClass: 'custom-dialog-container',
    });
  }

  // Hiển thị modal
  showCompanyModal() {
    this.isCompanyModalVisible = true;
  }

  // Đóng modal
  closeCompanyModal() {
    this.isCompanyModalVisible = false;
  }

  // Đóng modal
  onClose(): void {
    this.dialogRef.close(); // Đóng modal mà không trả về dữ liệu
  }

  // Lưu dữ liệu từ modal
  saveCompany(companyData: any) {
    console.log('Công ty mới:', companyData);
    this.closeCompanyModal();
  }
  onFormchangeHoten() {
    const control = this.form.get('hoTen');
    if (control) {
      const value = control.value;
      // Kiểm tra ký tự không hợp lệ
      const invalidCharacters = /[^a-zA-Z\s]/.test(value);
      if (invalidCharacters) {
        control.setErrors({ invalidCharacters: true });
      } else {
        control.setErrors(null); // Xóa lỗi nếu giá trị hợp lệ
      }
    }
  }
  openRackRateDialog(): void {
    const arrivalDate = this.form.get('arrivalDate')?.value;
    const departureDate = this.form.get('departureDate')?.value;
    const roomId = this.form.get('roomId')?.value;

    if (!arrivalDate || !departureDate || !roomId) {
      console.error('Thiếu dữ liệu để mở chi tiết giá phòng!');
      return;
    }

    console.log('Dữ liệu truyền đi:', { arrivalDate, departureDate, roomId });

    // Gọi dialog với dữ liệu
    this.showRackRateDialog = true;
  }


  closeRackRateDialog() {
    this.showRackRateDialog = false;
  }
}
