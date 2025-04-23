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
  @Input() cost!:number;
  @Input() code!:string;
  @Input() customerName!:string;
  @Input() address!:string;
  selectedCreditCard: any;

  selectedPaymentType: any;
  dataCredit: { id: number | undefined; name: string | undefined }[] = [];
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
  depositHistory: any[] = [];
  cashierList = ['Quan Tri', 'Thu Ngan 1', 'Thu Ngan 2']; // Danh sách thu ngân
  depositForm: FormGroup;
  @Output() close = new EventEmitter<void>();

  currentDate: Date = new Date();
  constructor(private fb: FormBuilder, private reservationsService: ReservationsService) {
    this.depositForm = this.fb.group({
      id: [0],
      resid: [0],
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
    this.depositForm.patchValue({
      roomId: this.roomId,
      amount:this.cost,
      customerName:this.customerName,
      address:this.address,
      code:this.code
    });
      // Lắng nghe sự thay đổi giá trị của depositAmount và paidAmount
      this.depositForm.get('amount')?.valueChanges.subscribe(value => {
        this.updateAmounts();
      });
      this.depositForm.get('paid')?.valueChanges.subscribe(value => {
        this.updateAmounts();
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

  onSubmit(): void {
    if (this.depositForm.valid) {
      console.log('Dữ liệu form:', this.depositForm.value);
    } else {
      console.log('Form không hợp lệ');
    }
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
