import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ServicePopupService } from './packages-popup.service';
import { PackagesService } from 'src/app/_services/packages.service';
import { TblPackages } from 'src/app/model/tblPackages';
import { TblGuestPackage } from 'src/app/model/TblGuestPackage';
import Swal from 'sweetalert2';
@Component({
  selector: 'app-packages',
  templateUrl: './packages.component.html',
  styleUrls: ['./packages.component.scss']
})
export class ServiceComponent implements OnInit {
  @Input() isServicePopupVisible = false;
  @Input() eventData: any;
  serviceForm!: FormGroup;
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  packagesForm: FormGroup;
  now = new Date();
  serviceList = [
    { id: 'early', name: 'EARLY CHECK IN' },
    { id: 'late', name: 'LATE CHECK OUT' }
  ];
  roomList: { roomId: number; guestName: string }[] = [];
  currencyList = ['VND', 'USD', 'EUR'];

  constructor(private fb: FormBuilder, private packagesService: PackagesService) {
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
    this.extractRoomList();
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
          guestName: `${roomId}: ${guest?.firstName ?? 'Không rõ tên'}`
        };
      });

      // Gán danh sách khách
      this.roomList = [...guestsInRoom];

      // Kiểm tra điều kiện để thêm "Toàn phòng"
      const hasAtLeastTwoGuests = this.eventData.linkGuestData.length >= 2;
      const hasManager = this.eventData.linkGuestData.some((link: any) => link.manager === 1);

      if (hasAtLeastTwoGuests && hasManager) {
        this.roomList.push({
          roomId: roomId,
          guestName: `${roomId}: Toàn phòng`
        });
      }

      console.log('=== DEBUG: roomList ===');
      console.log(this.roomList);
    } else {
      console.warn('Thiếu dữ liệu guestData, linkGuestData hoặc roomData');
    }
  }

  onClose() {
    this.isServicePopupVisible = false;
  }

  onSubmit() {
    if (this.packagesForm.valid) {
      const formData = this.packagesForm.value;

      const guestPackage: TblGuestPackage = {
        id: undefined, // hoặc formData.id nếu đang cập nhật
        reservationId: this.eventData?.reservationData?.resCode ?? null,
        linkGuestId: this.eventData?.linkGuestData?.[0]?.id ?? null,
        vDate: formData.vDate,
        timeCreate: formData.timeCreate,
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

      console.log('Submitting Guest Package:', guestPackage);

      this.packagesService.saveGuestPackage(guestPackage).subscribe({
        next: (res) => {
          Swal.fire({
            icon: 'success',
            title: 'Thành công',
            text: 'Lưu dịch vụ thành công!',
            timer: 2000,
            showConfirmButton: false,
          });
          this.isServicePopupVisible = false;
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


  // 👇 thêm hàm này
  onPayment(): void {
    console.log('Processing payment...');
    // xử lý thanh toán
  }
}
