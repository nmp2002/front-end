import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { PackagesService } from 'src/app/_services/packages.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblCreditCard } from 'src/app/model/TblCreditCard';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';
import Swal from 'sweetalert2';
interface PaymentRow {
  date: string;
  amountUsd: number;
  amountVnd: number;
  method: string;
  cardType: string;
  cardNumber: string;
  invoiceNumber: string;
  expireDate: string | Date;
  note: string;
  companyId?: number;
  creditCardId?: number;
  cvv?: string;
  exchangeRate?: number;
  guestId?: number;
  paymentId?: number;
  paymentNo?: number;
  resId?: number;
  timePayment?: number | string;
}
@Component({
  selector: 'app-payment-extension',
  templateUrl: './payment-extension.component.html',
  styleUrls: ['./payment-extension.component.scss']
})
export class PaymentExtensionComponent {
  @Input() invoiceNumberFromParent: string = '';
  @Input() usdToVndRate: number | null = null;
  @Input() isPaymentExtensionVisible: boolean = false;
  @Input() remainAmount: number;
  @Input() customerName: string;
  @Input() roomNo: string;
  @Input() currentDate: Date;
  @Input() currentTime: string;
  @Output() close = new EventEmitter<void>();
  @Input() paymentRows: any[] = [];
  @Output() paymentRowsChange = new EventEmitter<any[]>();
  paymentForm: FormGroup;
  selectedPaymentType: number = 1;
  payUsd: number = 0;
  payVnd: number = 0;
  selectedCreditCard: boolean = false;
   invoiceNumber: string = ''
  selectedCreditCardId = 1;
  cardNumber = '';
  expireDate: string | Date = '';
  cvv = '';
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  constructor(private fb: FormBuilder, private router: Router, private reservationService: ReservationsService, private packageService: PackagesService, private guestInvoiceService: GuestInvoiceService, private reservationsService: ReservationsService) {

    this.paymentForm = this.fb.group({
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
      note: ['']
    });
  }
  ngOnInit(): void {
    this.loadCredit();
    this.loadPaymentOption();
  }
  loadCredit(): void {
    this.reservationService.getCredit().subscribe(
      (data: TblCreditCard[]) => {
        this.dataCredit = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log("Danh sách thẻ tín dụng:", this.dataCredit);

        // ✅ Gán selectedCreditCard sau khi load xong danh sách thẻ
        const creditCardId = this.paymentForm.get('creditCardId')?.value;
        if (creditCardId) {
          this.selectedCreditCard = creditCardId;
        }
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách thẻ tín dụng:', error);
      }
    );
  }
  loadPaymentOption(): void {
    this.reservationService.getPayment().subscribe(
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
  onPaymentTypeChanged(e: any): void {
    this.selectedPaymentType = e.value;

    // Nếu chọn loại thẻ (id === 9), bật flag để hiển thị ô nhập thêm
    this.selectedCreditCard = this.selectedPaymentType === 9;

    if (!this.selectedCreditCard) {
      this.paymentForm.patchValue({
        creditCardId: null,
        cardNumber: '',
        expireDate: null,
        cvv: ''
      });
    }
  }
  onCreditCardSelected(e: any) {
    this.selectedCreditCardId = e.value;
    this.paymentForm.get('creditCardId')?.setValue(e.value);
  }

  get safeUsdToVndRate(): number {
    return this.usdToVndRate ?? 0;
  }

  get totalUsd(): number {
    // Số dư còn lại quy đổi về USD sau khi đã trừ cả VND và USD đã thanh toán
    const vndLeft = this.remainAmount - this.paidVnd - (this.paidUsd * (this.usdToVndRate || 0));
    return this.usdToVndRate && vndLeft > 0 ? +(vndLeft / this.usdToVndRate).toFixed(2) : 0;
  }

  get totalVnd(): number {
    // Số dư còn lại quy đổi về VND sau khi đã trừ cả USD và VND đã thanh toán
    const vndLeft = this.remainAmount - this.paidVnd - (this.paidUsd * (this.usdToVndRate || 0));
    return vndLeft > 0 ? Math.round(vndLeft) : 0;
  }

  get totalAmountUSD(): number {
    return this.usdToVndRate ? +(this.remainAmount / this.usdToVndRate).toFixed(2) : 0;
  }

  convertVndToUsd() {
    const vndLeft = this.remainAmount - (this.payVnd || 0);
    this.payUsd = this.usdToVndRate && vndLeft > 0 ? +(vndLeft / this.usdToVndRate).toFixed(2) : 0;
  }

  onAgree() {
    const total = this.paymentRows.reduce((sum, row) => sum + (row.amountUsd * this.safeUsdToVndRate + row.amountVnd), 0);
    if (total !== this.remainAmount) {
      alert('Tổng các khoản phải đúng bằng số tiền cần thanh toán!');
      return;
    }
    this.paymentRowsChange.emit(this.paymentRows);
    this.close.emit();
  }

  get paidVnd() {
    return this.paymentRows.reduce((sum, row) => sum + (row.amountVnd || 0), 0);
  }
  get paidUsd() {
    return this.paymentRows.reduce((sum, row) => sum + (row.amountUsd || 0), 0);
  }

  get remainUsd(): number {
    // Số USD còn lại quy đổi từ số dư VND
    return this.usdToVndRate
      ? +((this.remainAmount - this.paidVnd - (this.paidUsd * this.usdToVndRate)) / this.usdToVndRate).toFixed(2)
      : 0;
  }
  get remainVnd(): number {
    return this.remainAmount - this.paidVnd - (this.paidUsd * (this.usdToVndRate || 0));
  }
  addVndPayment() {
  const paymentId = this.paymentForm.get('paymentId')?.value;
  if (!paymentId || this.payVnd <= 0) return;
  const method = this.dataPayment ? (this.dataPayment.find(p => p.id === paymentId)?.name || '') : '';
  this.paymentRows.push({
    date: new Date().toISOString(),
    amountUsd: 0,
    amountVnd: this.payVnd,
    method: method,
    currencyId: 2,
    cardType: this.selectedCreditCard ? (this.dataCredit.find(c => c.id === this.selectedCreditCardId)?.name || '') : '',
    cardNumber: this.selectedCreditCard ? this.paymentForm.get('cardNumber')?.value || '' : '',
    expireDate: this.selectedCreditCard ? this.paymentForm.get('expireDate')?.value || '' : '',
    invoiceNumber: this.invoiceNumberFromParent || this.invoiceNumber,
    note: this.paymentForm.get('note')?.value || '',
    // Thêm các trường mở rộng:
    companyId: this.paymentForm.get('companyId')?.value,
    creditCardId: this.paymentForm.get('creditCardId')?.value,
    cvv: this.paymentForm.get('cvv')?.value,
    exchangeRate: this.usdToVndRate || 1,
    guestId: this.paymentForm.get('guestId')?.value,
    paymentId: paymentId,
    paymentNo: 0,
    resId: this.roomNo ? Number(this.roomNo) : undefined,
    timePayment: new Date().getTime(),
  });
  this.payVnd = 0;
  this.paymentForm.get('paymentId')?.setValue(null);
}
  addUsdPayment() {
  const paymentId = this.paymentForm.get('paymentId')?.value;
  if (!paymentId || this.payUsd <= 0) return;
  const method = this.dataPayment ? (this.dataPayment.find(p => p.id === paymentId)?.name || '') : '';
  this.paymentRows.push({
    date: new Date().toISOString(),
    amountUsd: this.payUsd,
    amountVnd: 0,
    method: method,
    currencyId: 1, // Giả sử USD có id là 1
    cardType: this.selectedCreditCard ? (this.dataCredit.find(c => c.id === this.selectedCreditCardId)?.name || '') : '',
    cardNumber: this.selectedCreditCard ? this.paymentForm.get('cardNumber')?.value || '' : '',
    expireDate: this.selectedCreditCard ? this.paymentForm.get('expireDate')?.value || '' : '',
    invoiceNumber: this.invoiceNumberFromParent || this.invoiceNumber,
    note: this.paymentForm.get('note')?.value || '',
    // Thêm các trường mở rộng:
    companyId: this.paymentForm.get('companyId')?.value,
    creditCardId: this.paymentForm.get('creditCardId')?.value,
    cvv: this.paymentForm.get('cvv')?.value,
    exchangeRate: this.usdToVndRate || 1,
    guestId: this.paymentForm.get('guestId')?.value,
    paymentId: paymentId,
    paymentNo: 0,
    resId: this.roomNo ? Number(this.roomNo) : undefined,
    timePayment: new Date().getTime(),
  });
  this.payUsd = 0;
  this.paymentForm.get('paymentId')?.setValue(null);
}
  onClose() {
    const totalPaid = this.paymentRows.reduce(
      (sum, row) => sum + (row.amountUsd * this.safeUsdToVndRate + row.amountVnd),
      0
    );
    if (totalPaid !== this.remainAmount) {
      Swal.fire({
        icon: 'warning',
        title: 'Thiếu tiền!',
        text: 'Bạn phải nhập đủ số tiền, số tiền còn lại phải bằng 0!',
        confirmButtonText: 'OK'
      });
      return; // Không đóng popup
    }
    this.paymentRowsChange.emit(this.paymentRows);
    this.close.emit();
  }
  onCancel() {
  // Reset paymentRows về rỗng
  this.paymentRows = [];

  // Reset lại các trường số tiền nếu có biến lưu giá trị gốc
  this.payUsd = 0;
  this.payVnd = 0;

  // Lấy lại số hoá đơn từ component cha (giả sử truyền qua @Input)
  if (this.invoiceNumberFromParent) {
    this.invoiceNumber = this.invoiceNumberFromParent;
  }
}
}
