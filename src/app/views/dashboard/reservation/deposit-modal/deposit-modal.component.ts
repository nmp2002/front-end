import { Component, EventEmitter, Output, OnInit, Input, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblCreditCard } from '../../../../model/TblCreditCard';
import { TblPaymentOptions } from '../../../../model/TblPaymentOptions';
import { TblDepositPayment } from 'src/app/model/TblDepositPayment';
import { DepositPaymentService } from 'src/app/_services/depositPayment.service';
import Swal from 'sweetalert2';
import notify from 'devextreme/ui/notify';

@Component({
  selector: 'app-deposit-modal',
  templateUrl: './deposit-modal.component.html',
  styleUrls: ['./deposit-modal.component.scss']
})
export class DepositModalComponent implements OnInit {
  @Input() roomId!: number;
  @Input() showDepositDialog = false;
  @Input() cost!: number;
  @Input() depositPayments!: any[];
  @Input() code!: string;
  @Input() customerName!: string;
  @Input() address!: string;
  @Input() resCode!: number;
  @Output() totalDepositAmountChange = new EventEmitter<number>();
  @Output() depositChanged = new EventEmitter<any[]>(); // emit mảng mới

  isAdding: boolean = false;
  editingId: number | null = null;
  focusedRowIndex = -1;
  selectedCreditCard: any;
  totalDepositAmount = 0;
  selectedPaymentType: any;
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  depositHistory: any[] = [];
  cashierList = ['Quan Tri', 'Thu Ngan 1', 'Thu Ngan 2']; // Danh sách thu ngân
  depositForm: FormGroup;
  selectedRowKeys: any[] = [];
  @Output() close = new EventEmitter<void>();
  dataGridData: any[] = [];
  currentDate: Date = new Date();
  constructor(private fb: FormBuilder, private reservationsService: ReservationsService, private depositPaymentService: DepositPaymentService) {
    this.depositForm = this.fb.group({
      id: [0],
      roomId: [0],
      resid: this.resCode,
      groupResid: [0],
      itemId: [0],
      bookingId: [0],
      depositNumber: [''],
      amount: [],
      paid: [0],
      currencyId: [1],
      exchangeRate: [0],
      depositDate: [new Date()],
      depositTime: [new Date().toLocaleTimeString()],
      cashierId: [''],
      customerName: [''],
      address: [''],
      note: [''],
      paymentId: [0],
      linkInvoiceId: [0],
      tranToId: [0],
      isRefund: [''],
      isCancelled: [],
      cancelledId: [0],
      cancelledDate: [null],
      cancelledNote: [''],
      isDeleted: [''],
      deletedId: [0],
      deletedDate: [null],
      deletedNote: ['']
    });
  }

  ngOnInit(): void {
    setInterval(() => {
      this.currentDate = new Date();
    }, 1000);

    console.log('roomId:', this.roomId);

    this.depositForm.patchValue({
      roomId: this.roomId,
      customerName: this.customerName,
      address: this.address,
      code: this.code
    });

    this.loadPaymentOption();

       if (this.depositPayments && Array.isArray(this.depositPayments)) {
    this.dataGridData = [...this.depositPayments];
    if (this.dataGridData.length > 0) {
      this.selectedRowKeys = [this.dataGridData[0].depositNumber];
      this.focusedRowIndex = 0;
    } else {
      this.selectedRowKeys = [];
      this.focusedRowIndex = -1;
    }
  }
  }


  ngOnChanges(changes: SimpleChanges): void {
  // Khi popup được mở ra
  if (changes['showDepositDialog'] && changes['showDepositDialog'].currentValue === true) {
    if (this.depositPayments && this.depositPayments.length > 0) {
      this.dataGridData = [...this.depositPayments];
      this.selectedRowKeys = [this.dataGridData[0].depositNumber];
      this.focusedRowIndex = 0;
      const firstRecord = this.dataGridData[0];
      this.depositForm.patchValue({
        depositNumber: firstRecord.depositNumber,
        roomId: firstRecord.roomId,
        customerName: firstRecord.customerName,
        address: firstRecord.address,
        amount: firstRecord.amount,
        note: firstRecord.note || '',
        currencyId: firstRecord.currencyId || 1,
        paymentId: firstRecord.paymentId || 0,
      });
    } else {
      // Nếu không có bản ghi nào, reset form với depositNumber mới
      this.onResetForm();
    }
  }

  if (changes['depositPayments'] && changes['depositPayments'].currentValue) {
    this.setDepositPayments(changes['depositPayments'].currentValue);
  }
}

  setDepositPayments(payments: any[]) {
    this.dataGridData = payments;
    this.updateTotalDepositAmount();  // gọi update khi set dữ liệu mới
  }

  getTotalDepositAmount(): number {
    if (!this.dataGridData || this.dataGridData.length === 0) {
      return 0;
    }
    return this.dataGridData.reduce((sum, dp) => sum + (dp.amount || 0), 0);
  }

  updateTotalDepositAmount() {
    this.totalDepositAmount = this.getTotalDepositAmount();
    this.totalDepositAmountChange.emit(this.totalDepositAmount);
  }


  onClose(): void {
    console.log('Modal đóng lại');
    this.close.emit();
  }
   onAddDeposit() {
  if (this.depositForm.valid) {
    const formData = this.depositForm.value;

    const newRecord: TblDepositPayment = {
      id: formData.id,
      resid: this.resCode,
      groupResid: formData.groupResid,
      itemId: formData.itemId,
      bookingId: formData.bookingId,
      depositNumber: formData.depositNumber,
      amount: formData.amount,
      paid: formData.paid,
      currencyId: formData.currencyId,
      exchangeRate: formData.exchangeRate,
      depositDate: formData.depositDate,
      depositTime: formData.depositTime,
      cashierId: formData.cashierId,
      customerName: formData.customerName,
      address: formData.address,
      note: formData.note,
      paymentId: this.selectedPaymentType,
      linkInvoiceId: formData.linkInvoiceId,
      tranToId: formData.tranToId,
      isRefund: formData.isRefund,
      isCancelled: formData.isCancelled,
      cancelledId: formData.cancelledId,
      cancelledDate: formData.cancelledDate,
      cancelledNote: formData.cancelledNote,
      isDeleted: formData.isDeleted,
      deletedId: formData.deletedId,
      deletedDate: formData.deletedDate,
      deletedNote: formData.deletedNote
    };

    if (this.editingId !== null) {
      // Sửa bản ghi đã tồn tại
      const index = this.dataGridData.findIndex(item => item.id === this.editingId);
      if (index > -1) {
        this.dataGridData[index] = { ...this.dataGridData[index], ...newRecord };
      }
    } else {
      // Thêm mới nếu chưa có depositNumber trùng
      const exists = this.dataGridData.some(dp => dp.depositNumber === newRecord.depositNumber);
      if (exists) {
        Swal.fire({
          icon: 'warning',
          title: 'Trùng mã đặt cọc',
          text: 'Mã depositNumber đã tồn tại, vui lòng sửa thay vì thêm mới!',
          confirmButtonText: 'Đóng'
        });
        return; // Không thêm mới nếu đã tồn tại
      }
      this.dataGridData.push(newRecord);
    }

    this.updateTotalDepositAmount();
    this.isAdding = true;

    this.depositPaymentService.saveDeposit(newRecord).subscribe({
      next: (response) => {
        Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: 'Lưu thông tin đặt cọc thành công!',
          confirmButtonText: 'OK'
        });
        this.isAdding = false;
        this.depositChanged.emit(this.dataGridData);
        this.editingId = null; // reset về chế độ thêm mới
        this.depositForm.reset(); // reset form sau khi lưu
      },
      error: (err) => {
        Swal.fire({
          icon: 'error',
          title: 'Lỗi',
          text: 'Có lỗi xảy ra khi lưu thông tin đặt cọc!',
          confirmButtonText: 'Đóng'
        });
        console.error('Lỗi khi lưu:', err);
        this.isAdding = false;
      }
    });
  }
}


  onRowClick(e: any) {
    const selectedData = e.data;
    this.focusedRowIndex = e.rowIndex;
    this.isAdding = false;
    this.editingId = selectedData.id; // đang sửa bản ghi nào

    this.depositForm.patchValue({
      customerName: selectedData.customerName || '',
      roomId: selectedData.roomId || '',
      address: selectedData.address || '',
      amount: selectedData.amount || 0,
      code: selectedData.currency || '',
      depositNumber: selectedData.depositNumber || '',
      note:selectedData.note || '',
      paymentId: selectedData.paymentId || 0,
      // ... các field khác nếu cần
    });

    this.currentDate = selectedData.depositDate;
    this.selectedPaymentType = selectedData.paymentId;
    this.selectedCreditCard = selectedData.creditCardTypeId;
  }


  onDeleteDeposit(): void {
  const depositNumber = this.depositForm.get('depositNumber')?.value;

  if (!depositNumber) {
    notify("Vui lòng chọn một bản ghi để xoá.", "warning", 2000);
    return;
  }

  Swal.fire({
    title: 'Bạn có chắc chắn?',
    text: "Bạn có muốn xoá hoá đơn đặt cọc này không?",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Có, xoá!',
    cancelButtonText: 'Huỷ',
    reverseButtons: true
  }).then((result) => {
    if (result.isConfirmed) {
      this.depositPaymentService.deleteDeposit(depositNumber).subscribe({
        next: () => {
          Swal.fire('Đã xoá!', 'Hoá đơn đã được xoá thành công.', 'success');
          // tải lại danh sách sau khi xoá
          this.depositForm.reset();
          this.editingId = null;
        },
        error: (err) => {
          Swal.fire('Lỗi!', 'Không thể xoá hoá đơn: ' + err.error, 'error');
        }
      });
    }
  });
}

  generateRandomCode(): number {
    return Math.floor(100000 + Math.random() * 900000); // 6 chữ số
  }

  onResetForm() {
    if (this.depositForm.valid) {
      this.isAdding = false;
      this.editingId = null;

      const formData = this.depositForm.value;

      this.depositPaymentService.getMaxDepositNumber().subscribe({
        next: (maxDepositNumberResponse) => {
          const newDepositNumber = maxDepositNumberResponse + 1;
          this.depositForm.reset({
            id: 0,
            roomId: formData.roomId,
            resid: 0,
            groupResid: 0,
            itemId: 0,
            bookingId: 0,
            depositNumber: newDepositNumber.toString(),  // gán depositNumber mới (chuyển thành string nếu cần)
            amount: null,
            paid: 0,
            currencyId: '',
            exchangeRate: 0,
            depositDate: new Date(),
            depositTime: new Date().toLocaleTimeString(),
            cashierId: '',
            customerName: formData.customerName,
            address: formData.address,
            note: '',
            paymentId: null,
            linkInvoiceId: 0,
            tranToId: 0,
            isRefund: '0',
            isCancelled: '0',
            cancelledId: 0,
            cancelledDate: '0',
            cancelledNote: '',
            isDeleted: '0',
            deletedId: 0,
            deletedDate: '0',
            deletedNote: ''
          });

          this.selectedPaymentType = null;
          this.selectedCreditCard = null;
        },
        error: (err: any) => {
          console.error('Lỗi khi lấy max deposit number', err);
          // Nếu lỗi, bạn vẫn reset form nhưng depositNumber để mặc định ''
          this.depositForm.reset({
            id: 0,
            roomId: formData.roomId,
            resid: 0,
            groupResid: 0,
            itemId: 0,
            bookingId: 0,
            depositNumber: '',
            amount: 0,
            paid: 0,
            currencyId: '',
            exchangeRate: 0,
            depositDate: new Date(),
            depositTime: new Date().toLocaleTimeString(),
            cashierId: '',
            customerName: formData.customerName,
            address: formData.address,
            note: '',
            paymentId: 0,
            linkInvoiceId: 0,
            tranToId: 0,
            isRefund: '0',
            isCancelled: '0',
            cancelledId: 0,
            cancelledDate: '0',
            cancelledNote: '',
            isDeleted: '0',
            deletedId: 0,
            deletedDate: '0',
            deletedNote: ''
          });
          this.selectedPaymentType = null;
          this.selectedCreditCard = null;
        }
      });
    }
  }

  getPaymentTypeName(id: number): string {
    const found = this.dataPayment.find(p => p.id === id);
    return (found?.name || '') as string;
  }

  calculateTotalDeposit(): void {
    this.totalDepositAmount = this.dataGridData.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
  }


  onCreditCardSelected(e: any) {
    console.log('Thẻ tín dụng được chọn:', e.value);
    this.selectedCreditCard = e.value;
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

  onPaymentTypeChanged(e: any) {
    console.log('Giá trị được chọn:', e.value);
    this.selectedPaymentType = e.value;

    if (this.selectedPaymentType === 9) {
      console.log('Gọi loadCredit()...');
      this.loadCredit();
    } else {
      console.log('Không phải phương thức ID = 9, xóa dataCredit');
      this.dataCredit = [];
      this.selectedCreditCard = null;
    }
  }
}
