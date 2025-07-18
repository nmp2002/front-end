import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ServicePopupService } from './packages-popup.service';
import { PackagesService } from 'src/app/_services/packages.service';
import { TblPackages } from 'src/app/model/tblPackages';
import { TblGuestPackage } from 'src/app/model/TblGuestPackage';
import Swal from 'sweetalert2';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblDiscounts } from 'src/app/model/tblDiscounts';
@Component({
  selector: 'app-packages',
  templateUrl: './packages.component.html',
  styleUrls: ['./packages.component.scss']
})
export class ServiceComponent implements OnInit {
  @Output() isServicePopupVisibleChange = new EventEmitter<boolean>();
  @Output() updated = new EventEmitter<void>();
  @Input() isServicePopupVisible = false;
  @Input() eventData: any;
  serviceForm!: FormGroup;
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  dataCurrency: { id: number | undefined; code: string | undefined }[] = [];
  dataDiscount: { id: number | undefined; name: string | undefined; discountPercent: number | undefined }[] = [];
  packagesForm: FormGroup;
  discountPercent: number = 0;
  now = new Date();
  roomList: { roomId: number; guestName: string; linkGuestId: number | null }[] = [];
  message: string = '';
  messageType: 'success' | 'error' | 'warning' | '' = '';
  currencyList = ['VND', 'USD', 'EUR'];
  isEditMode = false;
  isManualDiscount = false;
  constructor(private fb: FormBuilder, private packagesService: PackagesService, private reservationsService: ReservationsService, private servicePopupService: ServicePopupService) {
    this.packagesForm = this.fb.group({
      date: [this.now, Validators.required],        // ngày dùng dịch vụ
      time: [this.now, Validators.required],
      id: [null],
      packageId: [null],
      personType: [''],
      reservationId: [null],
      linkGuestId: [null],
      vDate: [this.now],
      createTime: [this.now],
      fromTime: [null],
      toTime: [null],
      amount: [null],
      discount: [null],
      totalDue: [null],
      credit: [null],
      debit: [null],
      blankDue: [null],
      discountId: [null],
      currencyId: [null],
      groupResId: [null],
      include: [''],
      note: [''],
      vat: [null],
      service: [null],
      tranToId: [null],
      refNumber: [''],
      posterId: [null],
      nightAuditUserId: [null],
      reDate: [null],
      reTime: [null],
      reNote: [''],
      linkInvoiceId: [null],
      suplierId: [null],
      fromDate: [null],
      toDate: [null],
      quantity: [null],
      price: [null],
      postType: [''],
      isCancel: [0],
      cashPaymentId: [null],
      priceIn: [null],
      discountPercent: [null],
      linkId: [null]
    });

  }

  ngOnInit(): void {
    this.loadPackages();
    this.loadCurrency();
    this.loadDiscount();
    this.extractRoomList();
    // Nếu có packageId truyền vào thì patch vào form
    if (this.eventData?.packageId) {
      this.packagesForm.patchValue({
        packageId: this.eventData.packageId
      });
    }
      this.packagesForm.get('amount')?.valueChanges.subscribe(() => {
    if (!this.isManualDiscount) {
      this.calculatePriceDiscount();
    }
  });
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['eventData'] && this.eventData?.guestPackageId) {
      this.isEditMode = true;
      this.packagesService.findGuestPackageById(this.eventData.guestPackageId).subscribe(pkg => {
        this.packagesForm.patchValue(pkg);
      });
    } else {
      this.isEditMode = false;
    }
  }
  loadPackages() {
    this.packagesService.getPackages().subscribe(
      (data: TblPackages[]) => {
        this.dataPackages = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log("Phương thức thanh toán:", this.dataPackages);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  extractRoomList() {
    console.log('=== DEBUG: eventData ===');
    console.log(this.eventData);

    if (
      this.eventData?.guestData?.length &&
      this.eventData?.linkGuestData?.length &&
      this.eventData.roomData
    ) {
      const roomId = this.eventData.roomData.id;

      // Danh sách khách đang ở phòng
      const guestsInRoom = this.eventData.linkGuestData.map((link: any) => {
        const guest = this.eventData.guestData.find((g: any) => g.id === link.guestId);
        return {
          roomId: roomId,
          guestName: guest?.firstName ? `${roomId}: ${guest.firstName}` : `${roomId}`,
          linkGuestId: link.id
        };
      });

      // Gán danh sách khách
      this.roomList = [...guestsInRoom];

      // Kiểm tra điều kiện để thêm "Toàn phòng"
      const hasAtLeastTwoGuests = this.eventData.linkGuestData.length >= 2;
      const hasManager = this.eventData.linkGuestData.some((link: any) => link.manager == 1);

      if (hasAtLeastTwoGuests && hasManager) {
        this.roomList.push({
          roomId: roomId,
          guestName: `${roomId}: Toàn phòng`,
          linkGuestId: null
        });
      }

      console.log('=== DEBUG: roomList ===');
      console.log(this.roomList);
    } else {
      console.warn('Thiếu dữ liệu guestData, linkGuestData hoặc roomData');
    }
  }
  loadDiscount(): void {
    this.reservationsService.getDiscount().subscribe(
      (data: TblDiscounts[]) => {
        this.dataDiscount = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.discountCategory,
          discountPercent: source.discount,
        }));
        console.log("Danh sách mệnh giá:", this.dataDiscount);
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }
  onDiscountChanged(event: any): void {
    const selectedDiscountId = event.value;
    console.log("selectedDiscountId:", selectedDiscountId);
    const selectedDiscount = this.dataDiscount.find(d => d.id === selectedDiscountId);
    const discountAmountControl = this.packagesForm.get('discount');

    this.isManualDiscount = selectedDiscountId === 6;

    if (this.isManualDiscount) {
      this.discountPercent = 0;
      discountAmountControl?.setValue(0);
    } else {
      this.discountPercent = selectedDiscount?.discountPercent || 0;
      this.calculatePriceDiscount();
    }
  }
  calculatePriceDiscount(): void {
  const amount = this.packagesForm.get('amount')?.value || 0;
  const percent = this.discountPercent || 0;
  const discountAmount = Math.round((amount * percent) / 100);

  this.packagesForm.get('discount')?.setValue(discountAmount, { emitEvent: false });
}

  patchGuestPackageIfExists(packageId: number): void {
    const reservationId = this.eventData?.reservationData?.resCode;

    if (!packageId || !reservationId) {
      console.warn('Thiếu packageId hoặc reservationId');
      return;
    }

    this.packagesService.findGuestPackageByRes(packageId, reservationId).subscribe({
      next: (data: TblGuestPackage | null) => {
        if (data) {
          this.packagesForm.patchValue({
            id: data.id,
            packageId: data.packageId,
            personType: data.personType,
            reservationId: data.reservationId,
            linkGuestId: data.linkGuestId,
            vDate: data.vDate ? new Date(data.vDate) : this.now,
            createTime: data.timeCreate ? new Date(data.timeCreate * 1000) : this.now,
            fromTime: data.fromTime,
            toTime: data.toTime,
            amount: data.amount,
            discount: data.discount,
            totalDue: data.totalDue,
            credit: data.credit,
            debit: data.debit,
            blankDue: data.blankDue,
            discountId: data.discountId,
            currencyId: data.currencyId,
            groupResId: data.groupResId,
            include: data.include,
            note: data.note,
            vat: data.vat,
            service: data.service,
            tranToId: data.tranToId,
            refNumber: data.refNumber,
            posterId: data.posterId,
            nightAuditUserId: data.nightAuditUserId,
            reDate: data.reDate,
            reTime: data.reTime,
            reNote: data.reNote,
            linkInvoiceId: data.linkInvoiceId,
            suplierId: data.suplierId,
            fromDate: data.fromDate,
            toDate: data.toDate,
            quantity: data.quantity,
            price: data.price,
            postType: data.postType,
            isCancel: data.isCancel,
            cashPaymentId: data.cashPaymentId,
            priceIn: data.priceIn,
            discountPercent: data.discountPercent,
            linkId: data.linkId
          });

          const matchedRoom = this.roomList.find(room => room.linkGuestId === data.linkGuestId);
          if (matchedRoom) {
            this.packagesForm.patchValue({
              guestName: matchedRoom.guestName
            });
          }

          console.log('🔁 Đã patch dữ liệu từ gói đã lưu trước đó:', data);
        } else {
          this.resetPackageFormPartial();
        }
      },
      error: (err) => {
        console.warn('Không có gói dịch vụ nào đã lưu trước đó:', err);
        this.resetPackageFormPartial();
      }
    });
  }
  resetPackageFormPartial(): void {
    this.packagesForm.patchValue({
      refNumber: '',
      amount: null,
      fromDate: null,
      toDate: null,
      note: '',
      guestName: '',
      vDate: this.now,
      createTime: this.now
    });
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
      const defaultItem = data.find(item => String(item.id) === String(item.isDefault));
      if (defaultItem) {
        this.packagesForm.get('currencyId')?.setValue(Number(defaultItem.id));
      }
    },
    (error) => {
      console.error('Lỗi khi lấy danh sách tiền tệ:', error);
    }
  );
}

  onClose() {
    this.isServicePopupVisible = false;
    this.isServicePopupVisibleChange.emit(false)
  }

  onSubmit() {
  if (this.packagesForm.valid) {
    const formData = this.packagesForm.value;
    const nowInSeconds = Math.floor(Date.now() / 1000);

    const isUpdate = !!formData.id;

    let guestPackage: TblGuestPackage;

    if (isUpdate) {
      // Sửa: chỉ cập nhật amount và currencyId, các trường còn lại giữ nguyên
      guestPackage = {
        id: formData.id,
        reservationId: formData.reservationId,
        linkGuestId: formData.linkGuestId,
        vDate: formData.vDate,
        timeCreate: formData.timeCreate,
        fromTime: formData.fromTime,
        toTime: formData.toTime,
        amount: formData.amount,           // cho phép sửa
        discount: formData.discount,
        totalDue: formData.totalDue,
        credit: formData.credit,
        debit: formData.debit,
        blankDue: formData.blankDue,
        discountId: formData.discountId,
        currencyId: formData.currencyId,   // cho phép sửa
        groupResId: formData.groupResId,
        include: formData.include,
        note: formData.note,
        vat: formData.vat,
        service: formData.service,
        tranToId: formData.tranToId,
        refNumber: formData.refNumber,
        posterId: formData.posterId,
        nightAuditUserId: formData.nightAuditUserId,
        reDate: formData.reDate,
        reTime: formData.reTime,
        reNote: formData.reNote,
        linkInvoiceId: formData.linkInvoiceId,
        suplierId: formData.suplierId,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        quantity: formData.quantity,
        price: formData.price,
        postType: formData.postType,
        isCancel: formData.isCancel,
        cashPaymentId: formData.cashPaymentId,
        priceIn: formData.priceIn,
        discountPercent: formData.discountPercent,
        linkId: formData.linkId,
        personType: formData.personType,
        packageId: formData.packageId
      };
    } else {
      // Tạo mới: giữ nguyên như cũ
      guestPackage = {
        id: undefined,
        reservationId: this.eventData?.reservationData?.resCode ?? null,
        linkGuestId: this.eventData?.linkGuestData?.[0]?.id ?? null,
        vDate: formData.vDate,
        timeCreate: nowInSeconds,
        fromTime: formData.fromTime,
        toTime: formData.toTime,
        amount: formData.amount,
        discount: formData.discount,
        totalDue: formData.totalDue,
        credit: formData.credit,
        debit: formData.debit,
        blankDue: formData.blankDue,
        discountId: formData.discountId,
        currencyId: formData.currencyId,
        groupResId: formData.groupResId,
        include: formData.include,
        note: formData.note,
        vat: formData.vat,
        service: formData.service,
        tranToId: formData.tranToId,
        refNumber: formData.refNumber,
        posterId: formData.posterId,
        nightAuditUserId: formData.nightAuditUserId,
        reDate: formData.reDate,
        reTime: formData.reTime,
        reNote: formData.reNote,
        linkInvoiceId: formData.linkInvoiceId,
        suplierId: formData.suplierId,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        quantity: formData.quantity,
        price: formData.price,
        postType: formData.postType,
        isCancel: formData.isCancel,
        cashPaymentId: formData.cashPaymentId,
        priceIn: formData.priceIn,
        discountPercent: formData.discountPercent,
        linkId: formData.linkId,
        personType: formData.personType,
        packageId: formData.packageId
      };
    }

    const request$ = isUpdate
      ? this.packagesService.updateGuestPackage(guestPackage)
      : this.packagesService.saveGuestPackage(guestPackage);

    request$.subscribe({
      next: (res) => {
        Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: isUpdate ? 'Cập nhật dịch vụ thành công!' : 'Lưu dịch vụ thành công!',
          timer: 2000,
          showConfirmButton: false,
        });
        this.updated.emit();
        // Reset lại form về trạng thái ban đầu để nhập tiếp
        this.packagesForm.reset();
        this.discountPercent = 0;
        this.isManualDiscount = false;
        this.isEditMode = false;
        // Nếu cần, patch lại các giá trị mặc định như ngày giờ, currency...
        this.packagesForm.patchValue({
          vDate: this.now,
          createTime: this.now
        });
        // Không đóng popup nữa
        // this.isServicePopupVisible = false;
        // this.isServicePopupVisibleChange.emit(false);
      },
      error: (err) => {
        Swal.fire({
          icon: 'error',
          title: 'Lỗi',
          text: 'Đã có lỗi khi lưu dịch vụ. Vui lòng thử lại.',
        });
        console.error('Lỗi khi lưu dịch vụ:', err);
      }
    });
  } else {
    Swal.fire({
      icon: 'warning',
      title: 'Chưa hợp lệ',
      text: 'Vui lòng kiểm tra lại dữ liệu nhập.',
    });
    console.warn('packagesForm chưa hợp lệ!');
  }
}
  get tongTien(): number {
    const amount = this.packagesForm.get('amount')?.value || 0;
    const discount = this.packagesForm.get('discount')?.value || 0;
    return amount - discount;
  }

  // 👇 thêm hàm này
  onPayment(): void {
    console.log('Processing payment...');
    // xử lý thanh toán
  }
}
