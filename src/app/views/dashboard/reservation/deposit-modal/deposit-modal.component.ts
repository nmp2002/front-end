import { Component, EventEmitter, Output, OnInit, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblCreditCard } from '../../../../model/TblCreditCard';
import { TblPaymentOptions } from '../../../../model/TblPaymentOptions';

@Component({
  selector: 'app-deposit-modal',
  templateUrl: './deposit-modal.component.html',
  styleUrls: ['./deposit-modal.component.scss']
})
export class DepositModalComponent implements OnInit {
  @Input() roomId!: number;
  @Input() cost!: number;
  @Input() code!: string;
  @Input() customerName!: string;
  @Input() address!: string;
  @Input() resCode!: number;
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
  @Output() close = new EventEmitter<void>();
  dataGridData: any[] = [];
  currentDate: Date = new Date();
  constructor(private fb: FormBuilder, private reservationsService: ReservationsService) {
    this.depositForm = this.fb.group({
      id: [0],
      roomId: [0],
      resid: this.resCode,
      groupResid: [0],
      itemId: [0],
      bookingId: [0],
      depositNumber: [''],
      amount: [0],
      paid: [0],
      currencyId: ['VND'],
      exchangeRate: [21500],
      depositDate: [new Date()],
      depositTime: [new Date().toLocaleTimeString()],
      cashierId: [''],
      customerName: [''],
      address: [''],
      note: [''],
      paymentId: [0],
      linkInvoiceId: [0],
      tranToId: [0],
      isRefund: [false],
      isCancelled: [false],
      cancelledId: [0],
      cancelledDate: [null],
      cancelledNote: [''],
      isDeleted: [false],
      deletedId: [0],
      deletedDate: [null],
      deletedNote: ['']
    });
  }

  ngOnInit(): void {
    setInterval(() => {
      this.currentDate = new Date();
    }, 1000)
    console.log('roomId:', this.roomId);
    this.depositForm.patchValue({
      roomId: this.roomId,
      customerName: this.customerName,
      address: this.address,
      code: this.code
    });

    this.loadPaymentOption();
  }

  // Hàm tính toán lại Tổng cộng và Tiền còn lại
  updateAmounts() {
    const depositAmount = this.depositForm.get('amount')?.value || 0;
    const paidAmount = this.depositForm.get('paid')?.value || 0;

    // Tính tổng cộng (Tiền đặt trước + Tiền đã trả)
    const totalAmount = depositAmount + paidAmount;
    this.depositForm.get('amount')?.setValue(totalAmount);

    // Tính tiền còn lại (Tổng cộng - Đã trừ)
    const remainingAmount = totalAmount - paidAmount;
    this.depositForm.get('paid')?.setValue(remainingAmount);
  }
  onClose(): void {
    console.log('Modal đóng lại');
    this.close.emit();
  }
  onAddDeposit() {
  if (this.depositForm.valid) {
    const formData = this.depositForm.value;

    const newRecord = {
      id: formData.id,
      roomId: formData.roomId,
      resid: formData.resid,
      groupResid: formData.groupResid,
      itemId: formData.itemId,
      bookingId: formData.bookingId,
      depositNumber: this.generateRandomCode(),
      amount: formData.amount,
      paid: formData.paid,
      currencyId: formData.currencyId,
      exchangeRate: formData.exchangeRate,
      depositDate: formData.depositDate,
      depositTime: formData.depositTime,
      cashierId: 'Quan Tri',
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
      const index = this.dataGridData.findIndex(item => item.id === this.editingId);
      if (index > -1) {
        this.dataGridData[index] = { ...this.dataGridData[index], ...newRecord };
      }
    } else {
      // ➕ Thêm mới bản ghi
      this.dataGridData.push(newRecord);
      this.isAdding = true;
      this.editingId = null;
    }

    this.calculateTotalDeposit();
    this.isAdding = false;
    this.editingId = null;
    console.log('Dữ liệu đã thêm/cập nhật:', this.dataGridData);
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
    code: selectedData.currency || 'VND',
    // ... các field khác nếu cần
  });

  this.currentDate = selectedData.depositDate;
  this.selectedPaymentType = selectedData.paymentId;
  this.selectedCreditCard = selectedData.creditCardTypeId;
}



  generateRandomCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
  onResetForm() {
     if (this.depositForm.valid) {
       this.isAdding = false;
        this.editingId = null;
      const formData = this.depositForm.value;
  // Reset form sau khi thêm mới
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
        currencyId: 'VND',
        exchangeRate: 21500,
        depositDate: new Date(),
        depositTime: new Date().toLocaleTimeString(),
        cashierId: '',
        customerName: formData.customerName,
        address: formData.address,
        note: '',
        paymentId: 0,
        linkInvoiceId: 0,
        tranToId: 0,
        isRefund: false,
        isCancelled: false,
        cancelledId: 0,
        cancelledDate: null,
        cancelledNote: '',
        isDeleted: false,
        deletedId: 0,
        deletedDate: null,
        deletedNote: ''
      });
    this.selectedPaymentType = null;
    this.selectedCreditCard = null;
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
